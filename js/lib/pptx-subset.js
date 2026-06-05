/* Subset a .pptx to a chosen set of 1-based slide numbers (deck order),
   pruning media/embeddings/notes referenced only by removed slides.

   Pure JSZip so the SAME code runs in Node (for validation) and in the
   browser (inlined into the playbook HTML). Exposes window.subsetPptx /
   module.exports.subsetPptx(zipData, keepNumbers, JSZip) -> Promise<Uint8Array>.

   It is intentionally conservative: it only removes whole slide / notes /
   media / embedding parts plus their relationship + content-type entries.
   Layouts, masters, themes and tags are always kept, so output always opens.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PptxSubset = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  function partDirOfRels(relsPath) {
    // ppt/slides/_rels/slide1.xml.rels -> ppt/slides/
    // ppt/_rels/presentation.xml.rels -> ppt/
    return relsPath.replace(/_rels\/[^/]*$/, '');
  }

  function joinPath(baseDir, target) {
    if (target.indexOf('/') === 0) return target.slice(1);
    const parts = (baseDir + target).split('/');
    const out = [];
    for (const p of parts) {
      if (p === '..') out.pop();
      else if (p === '.' || p === '') continue;
      else out.push(p);
    }
    return out.join('/');
  }

  function isMediaOrEmbed(path) {
    return /^ppt\/(media|embeddings)\//.test(path);
  }

  // Parse a .rels xml -> array of {id, target(abs)}
  function parseRels(relsPath, xml) {
    const dir = partDirOfRels(relsPath);
    const out = [];
    const re = /<Relationship\b[^>]*\/?>/g;
    let m;
    while ((m = re.exec(xml)) !== null) {
      const tag = m[0];
      const idm = tag.match(/\bId="([^"]+)"/);
      const tgm = tag.match(/\bTarget="([^"]+)"/);
      const mode = tag.match(/\bTargetMode="([^"]+)"/);
      if (!idm || !tgm) continue;
      if (mode && mode[1] === 'External') { out.push({ id: idm[1], target: null, raw: tgm[1] }); continue; }
      out.push({ id: idm[1], target: joinPath(dir, tgm[1]), raw: tgm[1] });
    }
    return out;
  }

  async function subsetPptx(zipData, keepNumbers, JSZip) {
    JSZip = JSZip || (typeof require === 'function' ? require('jszip') : window.JSZip);
    const zip = await JSZip.loadAsync(zipData);
    const keep = new Set(keepNumbers.map(Number));

    // --- presentation.xml + its rels -------------------------------------
    let pres = await zip.file('ppt/presentation.xml').async('string');
    const presRelsPath = 'ppt/_rels/presentation.xml.rels';
    let presRels = await zip.file(presRelsPath).async('string');
    const presRelMap = {};
    for (const r of parseRels(presRelsPath, presRels)) presRelMap[r.id] = r.target;

    const sldRIds = [];
    const reS = /<p:sldId\b[^>]*?r:id="([^"]+)"[^>]*?\/?>/g;
    let mm;
    while ((mm = reS.exec(pres)) !== null) sldRIds.push(mm[1]);

    const removeRIds = [];
    const removeSlideParts = new Set();
    const keepSlideParts = new Set();
    sldRIds.forEach((rId, i) => {
      const num = i + 1;
      const part = presRelMap[rId];
      if (!part) return;
      if (keep.has(num)) keepSlideParts.add(part);
      else { removeRIds.push(rId); removeSlideParts.add(part); }
    });

    // --- collect all rels files ------------------------------------------
    const relsFiles = [];
    zip.forEach((p) => { if (/(^|\/)_rels\/[^/]*\.rels$/.test(p)) relsFiles.push(p); });

    function relsPathFor(part) { // ppt/slides/slide1.xml -> ppt/slides/_rels/slide1.xml.rels
      const i = part.lastIndexOf('/');
      return part.slice(0, i + 1) + '_rels/' + part.slice(i + 1) + '.rels';
    }

    // notes referenced by kept slides -> keep; others -> remove
    const keptNotes = new Set();
    for (const sp of keepSlideParts) {
      const rp = relsPathFor(sp);
      const f = zip.file(rp);
      if (!f) continue;
      for (const r of parseRels(rp, await f.async('string'))) {
        if (r.target && /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(r.target)) keptNotes.add(r.target);
      }
    }
    const allNotes = [];
    zip.forEach((p) => { if (/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(p)) allNotes.push(p); });
    const removeNotes = new Set(allNotes.filter((n) => !keptNotes.has(n)));

    // --- referenced media/embeddings (by everything we keep) -------------
    const excludedRels = new Set();
    for (const sp of removeSlideParts) excludedRels.add(relsPathFor(sp));
    for (const np of removeNotes) excludedRels.add(relsPathFor(np));

    const referenced = new Set();
    for (const rp of relsFiles) {
      if (excludedRels.has(rp)) continue;
      const f = zip.file(rp);
      if (!f) continue;
      for (const r of parseRels(rp, await f.async('string'))) {
        if (r.target && isMediaOrEmbed(r.target)) referenced.add(r.target);
      }
    }

    const prunable = [];
    zip.forEach((p) => { if (isMediaOrEmbed(p) && !referenced.has(p)) prunable.push(p); });

    // --- edit presentation.xml (drop sldId) ------------------------------
    for (const rId of removeRIds) {
      const re = new RegExp('<p:sldId\\b[^>]*?r:id="' + rId + '"[^>]*?/>', 'g');
      pres = pres.replace(re, '');
    }
    zip.file('ppt/presentation.xml', pres);

    // --- edit presentation rels (drop slide relationships) ---------------
    for (const rId of removeRIds) {
      const re = new RegExp('<Relationship\\b[^>]*?\\bId="' + rId + '"[^>]*?/>', 'g');
      presRels = presRels.replace(re, '');
    }
    zip.file(presRelsPath, presRels);

    // --- edit [Content_Types].xml (drop overrides) -----------------------
    let ct = await zip.file('[Content_Types].xml').async('string');
    const dropParts = new Set([...removeSlideParts, ...removeNotes]);
    for (const part of dropParts) {
      const re = new RegExp('<Override\\b[^>]*?PartName="/' + part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*?/>', 'g');
      ct = ct.replace(re, '');
    }
    zip.file('[Content_Types].xml', ct);

    // --- remove parts ----------------------------------------------------
    const toRemove = [];
    for (const sp of removeSlideParts) { toRemove.push(sp, relsPathFor(sp)); }
    for (const np of removeNotes) { toRemove.push(np, relsPathFor(np)); }
    for (const md of prunable) toRemove.push(md);
    for (const p of toRemove) zip.remove(p);

    const opts = { compression: 'DEFLATE', compressionOptions: { level: 6 } };
    if (typeof module === 'object' && module.exports) { opts.type = 'nodebuffer'; }
    else { opts.type = 'blob'; opts.mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'; }
    return zip.generateAsync(opts);
  }

  return { subsetPptx: subsetPptx, _joinPath: joinPath };
});
