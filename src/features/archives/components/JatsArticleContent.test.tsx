import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { JatsArticleContent } from "./JatsArticleContent";

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<article xmlns:xlink="http://www.w3.org/1999/xlink" dtd-version="1.3">
  <front><article-meta>
    <abstract><p>Abstract with <italic>emphasis</italic>.</p></abstract>
    <kwd-group><kwd>JATS</kwd><kwd>XML</kwd></kwd-group>
  </article-meta></front>
  <body>
    <sec><title>Introduction</title><p>Text with <bold>strong emphasis</bold>.</p>
      <fig id="fig-1"><label>Figure 1</label><caption><p>Figure caption</p></caption><alt-text>A chart</alt-text><graphic xlink:href="uploads/chart.png"/></fig>
      <table-wrap id="table-1"><label>Table 1</label><caption><p>Table caption</p></caption><table><thead><tr><th>Variable</th></tr></thead><tbody><tr><td>Value</td></tr></tbody></table></table-wrap>
      <supplementary-material xlink:href="uploads/data.csv"><label>Dataset</label></supplementary-material>
    </sec>
  </body>
  <back><ref-list><title>References</title><ref id="ref-1"><label>1</label><mixed-citation>Reference text</mixed-citation></ref></ref-list></back>
</article>`;

test("renders approved JATS abstract, keywords, sections, figures, tables, supplementary files and references", () => {
    const html = renderToStaticMarkup(<JatsArticleContent xml={xml} />);

    assert.match(html, /Abstract with <em>emphasis<\/em>/);
    assert.match(html, /Keywords/);
    assert.match(html, /Introduction/);
    assert.match(html, /<strong>strong emphasis<\/strong>/);
    assert.match(html, /<img[^>]+src="uploads\/chart\.png"[^>]+alt="A chart"/);
    assert.match(html, /<table[^>]*>/);
    assert.match(html, /uploads\/data\.csv/);
    assert.match(html, /Reference text/);
});

test("does not emit arbitrary XML element names as executable HTML", () => {
    const unsafeXml = xml.replace("<p>Text with", "<p><script>alert(1)</script>Text with");
    const html = renderToStaticMarkup(<JatsArticleContent xml={unsafeXml} />);

    assert.equal(html.toLowerCase().includes("<script"), false);
    assert.match(html, /alert\(1\)/);
});
