import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { JSDOM } from "jsdom";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const pageUrl = "https://www.itsbio.co.kr/products/abm/genetic-materials/expression-ready-libraries/control-vectors-and-viruses";
const browser = new JSDOM("<!doctype html><html><body></body></html>", { url: pageUrl });

Object.assign(globalThis, {
  window: browser.window,
  document: browser.window.document,
  DOMParser: browser.window.DOMParser,
  Element: browser.window.Element,
  HTMLElement: browser.window.HTMLElement,
  HTMLAnchorElement: browser.window.HTMLAnchorElement,
  HTMLTableElement: browser.window.HTMLTableElement,
  HTMLTableRowElement: browser.window.HTMLTableRowElement,
});

const { sanitizeAndStyle, applyBreastCancerFilter } = await import("../components/site/HtmlContent.tsx");
const akt1SourceUrl = "https://www.abmgood.com/AKT1-Lentiviral-Vector-Human-CMV-pLenti-GIII-CMV-LC111710.html";
const breastCollection = new JSDOM(sanitizeAndStyle(`
<section id="cell-lines-content"><div class="filter-wrap"></div><table id="breast-table"><tbody>
<tr><td><a href="/products/abm/staged/product/T2">T2</a></td><td>Model Two</td><td>Drug Resistant</td></tr>
<tr><td><a href="/products/abm/staged/product/T1">T1</a></td><td>Model One</td><td>Triple Negative Breast Cancer</td></tr>
</tbody></table></section>
<section id="gene-tools-content"><div class="filter-wrap"></div><table id="gene-tools-table"><tbody>
<tr><td>AKT1</td><td>Human (H. sapiens)</td><td><a href="/products/abm/legacy?u=${encodeURIComponent(akt1SourceUrl)}">Lentivirus</a></td></tr>
<tr><td>Akt1</td><td>Mouse (M. musculus)</td><td><a href="/products/abm/staged/product/LV2">Lentivirus</a></td></tr>
</tbody></table></section>`, "https://www.abmgood.com", "abm-landing"), { url: "https://www.itsbio.co.kr" }).window.document;
const breastRoot = breastCollection.body;
assert.equal(breastRoot.querySelectorAll(".abm-breast-filters").length, 2, "Both imported filter placeholders should become controls");
assert.equal(breastRoot.querySelectorAll(".abm-breast-filter-count").length, 0, "The official page has no extra result counter");
const breastRows = [...breastRoot.querySelectorAll("#breast-table tbody tr")];
assert.deepEqual(breastRows.map((row) => row.cells[0].textContent), ["T2", "T4036", "T5440", "T4551", "T4851", "T1"]);
for (const row of breastRows.slice(1, 5)) {
  assert.equal(row.cells[2].textContent, "Primary Mammary Cells");
  assert.equal(row.cells[0].querySelector("a")?.getAttribute("href"), `/products/abm/staged/product/${row.cells[0].textContent}`);
}
assert.deepEqual([...breastRoot.querySelectorAll('#cell-lines-content .abm-breast-filter-button')].map((el) => el.textContent), ["All", "Drug Resistant", "Primary Mammary Cells", "Triple Negative Breast Cancer"]);
assert.deepEqual([...breastRoot.querySelectorAll('#gene-tools-content .abm-breast-filter-button')].map((el) => el.textContent), ["All Species", "Human", "Mouse"]);
const mouseFilter = breastRoot.querySelector('#gene-tools-content [data-filter-value="Mouse (M. musculus)"]');
applyBreastCancerFilter(breastRoot, mouseFilter);
assert.deepEqual([...breastRoot.querySelectorAll("#gene-tools-table tbody tr")].map((row) => row.hidden), [true, false]);
assert.equal(mouseFilter.getAttribute("aria-pressed"), "true");
const akt1Link = breastRoot.querySelector("#gene-tools-table a");
assert.equal(akt1Link.getAttribute("href"), akt1SourceUrl, "Gene tools must keep their exact ABM product URL");
assert.equal(akt1Link.getAttribute("target"), "_blank");
assert.equal(akt1Link.getAttribute("rel"), "noopener noreferrer");
assert.equal(breastRoot.querySelectorAll('#gene-tools-table a[href*="/products/abm/products?q="]').length, 0);
assert.equal(breastRoot.querySelector('#gene-tools-table tbody tr:nth-child(2) a').getAttribute("href"), "/products/abm/staged/product/LV2", "Existing ITS BIO product links remain unchanged");
applyBreastCancerFilter(breastRoot, breastRoot.querySelector('#gene-tools-content [data-filter-value=""]'));
assert.deepEqual([...breastRoot.querySelectorAll("#gene-tools-table tbody tr")].map((row) => row.hidden), [false, false]);
applyBreastCancerFilter(breastRoot, breastRoot.querySelector('#cell-lines-content [data-filter-value="Drug Resistant"]'));
assert.deepEqual([...breastRoot.querySelectorAll("#breast-table tbody tr")].map((row) => row.hidden), [false, true, true, true, true, true]);
const rnase = new JSDOM(sanitizeAndStyle(`<table><tbody><tr><td>Description</td><td>
<table><tbody><tr><td>Save 20% when you buy abm's RNase R bundled with RNaseOFF Ribonuclease Inhibitor. Click <a href="https://www.abmgood.com/rnase-r-with-rnaseoff-bundle.html">here</a> and add this bundle to your cart to save instantly!</td></tr></tbody></table>
<p>RNase R efficiently digests linear RNA species.</p>
<table><tbody><tr><th>Product Component</th><th>Quantity</th></tr><tr><td>RNase R (10 U/µl)</td><td>50 µl</td></tr></tbody></table>
</td></tr></tbody></table>`, "https://www.abmgood.com", "abm-detail")).window.document;
assert.doesNotMatch(rnase.body.textContent, /when you buy|save instantly|cart/i);
assert.match(rnase.body.textContent, /RNase R efficiently digests linear RNA species/);
assert.match(rnase.body.textContent, /RNase R \(10 U\/µl\)/);
assert.match(rnase.body.textContent, /50 µl/);
const { normalizeAbmCategoryTitle } = await import("../lib/abm/category-labels.ts");
for (const [path, menu, imported, expected] of [
  ["genetic-materials/expression-systems/lentiviral-vectors", "Lentiviral Vectors", "Recombinant Lentiviral Vectors", "Lentiviral Vectors & Virus"],
  ["genetic-materials/expression-ready-libraries/lentiviral-vectors-and-virus", "Lentiviral Vectors & Virus", "Lentiviral Gene Expression & Overexpression Library", "Lentiviral Vectors & Virus"],
  ["genetic-materials/expression-systems/aav-vectors", "AAV Vectors", "Recombinant AAV Vectors", "AAV Vectors"],
  ["genetic-materials/expression-ready-libraries/mirna", "miRNA", "miRNA Technology", "miRNA"],
]) {
  const pathname = `/products/abm/${path}`;
  const fixture = new JSDOM(`<aside><a href="${pathname}"><span>${menu}</span><span aria-hidden="true">›</span></a></aside><nav aria-label="Breadcrumb"><span aria-current="page">old slug</span></nav><main><h1>${imported}</h1><p>Keep the source description.</p><h2>Resources</h2><table><tr><td>LV900</td></tr></table></main>`, { url: `https://www.itsbio.co.kr${pathname}` }).window.document;
  normalizeAbmCategoryTitle(fixture, pathname);
  normalizeAbmCategoryTitle(fixture, pathname);
  assert.equal(fixture.querySelector("main h1").textContent, expected);
  assert.equal(fixture.querySelector('[aria-current="page"]').textContent, expected);
  assert.equal(fixture.querySelector("main p").textContent, "Keep the source description.");
  assert.equal(fixture.querySelector("main h2").textContent, "Resources");
  assert.equal(fixture.querySelector("td").textContent, "LV900");
}
const productTitleFixture = new JSDOM('<aside><a href="/products/abm/staged/product/LV900">qPCR Virus Titer Kits</a></aside><main><h1>qPCR Lentivirus Titer Kit</h1></main>', { url: "https://www.itsbio.co.kr" }).window.document;
normalizeAbmCategoryTitle(productTitleFixture, "/products/abm/staged/product/LV900");
assert.equal(productTitleFixture.querySelector("h1").textContent, "qPCR Lentivirus Titer Kit");
const { extractAbmTableCatalogNumbers } = await import("../lib/abm/table-catalog.ts");
const { restorePackagingMixesBlocks } = await import("../lib/abm/packaging-mixes.ts");
const { internalizeAbmHref } = await import("../lib/abm/internal-links.ts");
const { createAbmCrisprSearchForm } = await import("../lib/abm/crispr-search.ts");
const { restoreCrisprCatalogSearch } = await import("../components/products/AbmGeneticMaterialsPolishClient.tsx");

const { stripUnwantedAbmNav } = await import("../lib/abm/category-html.ts");
const precedingContent = `<!--<h3>Overview</h3>--><p>siRNA library overview</p>
<h3>Additional Information</h3><p>Vector delivery information</p>
<h3>Documents</h3><p>Manual link</p>`;
const strippedCategory = stripUnwantedAbmNav(`${precedingContent}
<h3><strong>Top Publications</strong></h3><table><tr><td>Duplicate citation</td></tr></table>
<h3>FAQs</h3><p>Keep the answer</p>`);
assert.equal(strippedCategory.includes(precedingContent), true, "Publication cleanup must preserve earlier headings and overview");
assert.equal(strippedCategory.includes("Duplicate citation"), false);
assert.equal(strippedCategory.includes("Keep the answer"), true);
const strippedResources = stripUnwantedAbmNav(`${precedingContent}<h3>Resources</h3><ul class="htmlcontent-home"><li>Duplicate resource</li></ul><h3>FAQs</h3>`);
assert.equal(strippedResources.includes(precedingContent), true);
assert.equal(strippedResources.includes("Duplicate resource"), false);

const publicationCards = stripUnwantedAbmNav(`${precedingContent}<h3>Top Publications</h3><div>Keep publication cards</div><h3>FAQs</h3><table><tr><td>Keep FAQ table</td></tr></table>`);
assert.equal(publicationCards.includes("Keep FAQ table"), true, "Publication cleanup must not cross into FAQ tables");
const siRnaLandings = JSON.parse(readFileSync(new URL("../data/abm-sirna-landings.json", import.meta.url), "utf8"));
for (const landing of siRnaLandings) {
  const doc = new JSDOM(sanitizeAndStyle(stripUnwantedAbmNav(landing.html), "https://www.abmgood.com", "abm-detail")).window.document;
  assert.equal(doc.querySelectorAll(".abm-sirna-resource-grid img").length, 3);
  assert.equal(doc.querySelectorAll("details").length, 4);
  assert.equal(doc.querySelectorAll("script,iframe,form,input").length, 0);
  assert.equal(doc.body.textContent.includes("Search results will be displayed here"), false);
  assert.equal(doc.querySelector(".abm-sirna-search a")?.getAttribute("href"), landing.sourceUrl);
  assert.equal(doc.querySelector(".abm-sirna-search a")?.getAttribute("target"), "_blank");
  assert.equal(doc.querySelectorAll(".abm-sirna-publication-grid").length, 1);
  assert.equal(doc.body.textContent.includes("convergent promoter"), true);
  for (const image of doc.querySelectorAll("img")) assert.equal(image.getAttribute("src").startsWith("/images/abm/sirna-"), true);
  for (const a of doc.querySelectorAll('a[href^="#"]')) assert.ok(doc.getElementById(a.hash.slice(1)), `Missing siRNA anchor ${a.hash}`);
  for (const a of doc.querySelectorAll('a[href*=".pdf"]')) assert.equal(/\.html\//.test(a.getAttribute("href")), false);
}

const { createAbmExpressionLibrarySearchForm, EXPRESSION_LIBRARY_OPTIONS } = await import("../lib/abm/expression-library-search.ts");
const { restoreExpressionLibrarySearch } = await import("../components/products/AbmGeneticMaterialsPolishClient.tsx");
const expressionLandings = JSON.parse(readFileSync(new URL("../data/abm-expression-library-landings.json", import.meta.url), "utf8"));
assert.equal(expressionLandings.length, 12);
for (const landing of expressionLandings) {
  const doc = new JSDOM(sanitizeAndStyle(stripUnwantedAbmNav(landing.html), "https://www.abmgood.com", "abm-detail")).window.document;
  assert.ok(doc.querySelector(".abm-library-official"));
  assert.equal(doc.querySelectorAll("script,iframe,input,form").length, 0);
  assert.equal(doc.body.textContent.includes("Search results will be displayed here"), false);
  assert.equal(doc.querySelectorAll("[onclick],[onload],[onerror]").length, 0);
  for (const image of doc.querySelectorAll("img")) assert.equal(image.getAttribute("src").startsWith("/images/abm/library/"), true);
  for (const a of doc.querySelectorAll('a[data-library-preview]')) assert.ok(a.getAttribute("href").startsWith("/images/abm/library/"));
  for (const a of doc.querySelectorAll('a[href^="#"]')) assert.ok(doc.getElementById(a.hash.slice(1)), `${landing.key}: missing anchor ${a.hash}`);
  restoreExpressionLibrarySearch(doc);
  restoreExpressionLibrarySearch(doc);
  assert.equal(doc.querySelectorAll("form").length, landing.key === "control-vectors-and-viruses" ? 0 : 1);
  if (!landing.key) {
    const comparison = doc.querySelector("table");
    assert.equal(comparison.rows.length, 4);
    assert.ok([...comparison.rows].every(row => row.cells.length === 3));
    assert.ok(doc.body.textContent.includes("Key Advantages"));
  }
  if (landing.key === "lentiviral-vectors-and-virus") {
    const promoter = doc.querySelector(".abm-lenti-promoter-table");
    const packaging = doc.querySelector(".abm-lenti-packaging-table");
    assert.equal(promoter?.dataset.abmTableLayout, "editorial");
    assert.equal(packaging?.dataset.abmTableColumns, "4");
    assert.equal(packaging?.rows[0].cells[1].textContent.trim(), "Plasmids Required");
    const inventory = doc.querySelector(".abm-lenti-related-table");
    assert.ok(inventory?.querySelector(".abm-col-catalog"));
    assert.equal(inventory?.hasAttribute("data-abm-table-layout"), false);
    for (const text of ["Third-Generation Lentiviral Transfer Vector Design", "Promoters, Reporters & Selection Markers", "Lentiviral Gene Overexpression Data"]) assert.ok(doc.body.textContent.includes(text));
  }
  for (const th of doc.querySelectorAll("th")) assert.notEqual(th.textContent.trim().toLowerCase(), "price");
  assert.equal(/(?:US|CA)?\$\s*\d/.test(doc.body.textContent), false, `${landing.key}: visible manufacturer price`);
}
const expressionSearch = createAbmExpressionLibrarySearchForm(document, "all");
assert.equal(expressionSearch.checkValidity(), false);
expressionSearch.querySelector('input[name="query"]').value = "TP53";
for (const option of EXPRESSION_LIBRARY_OPTIONS) {
  const select = expressionSearch.querySelector('select[aria-label="Choose expression library"]');
  select.value = option.key;
  select.dispatchEvent(new browser.window.Event("change"));
  const destination = new URL(expressionSearch.action);
  destination.search = new URLSearchParams(new browser.window.FormData(expressionSearch));
  assert.equal(destination.origin, "https://www.abmgood.com");
  assert.equal(destination.pathname, "/search");
  assert.equal(destination.searchParams.get("query"), "TP53");
  assert.deepEqual(destination.searchParams.getAll("fc_ids[]"), [...option.categories]);
  assert.equal(destination.searchParams.has("sp[]"), false);
  assert.equal(destination.searchParams.has("_token"), false);
  assert.equal(expressionSearch.target, "_blank");
  assert.equal(expressionSearch.checkValidity(), true);
}
const expressionSpecies = expressionSearch.querySelector('select[aria-label="Choose species"]');
expressionSpecies.value = "Human";
expressionSpecies.dispatchEvent(new browser.window.Event("change"));
assert.deepEqual(new browser.window.FormData(expressionSearch).getAll("sp[]"), ["Human"]);
expressionSpecies.value = "";
expressionSpecies.dispatchEvent(new browser.window.Event("change"));
assert.deepEqual(new browser.window.FormData(expressionSearch).getAll("sp[]"), []);

for (const [id, heading, level, category] of [
  ["abm-crispr-hub", "Find CRISPR sgRNA &amp; Genome Editing Products for Your Gene", "h2", "67"],
  ["crispr-ko-page", "Search Your Target Gene", "h3", "68"],
  ["abm-crispra-hub", "Search Activation sgRNA Library", "h2", "69"],
]) {
  const fixture = new JSDOM(`<div class="itsbio-html"><div id="${id}"><${level}>${heading}</${level}><p>Search explanation</p><div class="result-section">Search results will be displayed here</div><h2>Resources</h2><p>Keep resources</p></div></div>`).window.document;
  restoreCrisprCatalogSearch(fixture);
  restoreCrisprCatalogSearch(fixture);
  assert.equal(fixture.querySelectorAll("form").length, 1, `${id} must have one working search`);
  assert.equal(Array.from(fixture.querySelectorAll('input[name="fc_ids[]"]')).at(-1)?.value, category);
  assert.equal(fixture.querySelector("form")?.target, "_blank");
  assert.equal(fixture.body.textContent.includes("Keep resources"), true);
  assert.equal(fixture.body.textContent.includes("Search results will be displayed here"), false);
}

for (const [kind, categories] of Object.entries({ all: ["57", "67"], knockout: ["57", "67", "68"], activation: ["57", "67", "69"] })) {
  const form = createAbmCrisprSearchForm(document, kind);
  assert.equal(form.method, "get");
  assert.equal(form.target, "_blank");
  assert.equal(form.rel, "noopener noreferrer");
  assert.equal(form.checkValidity(), false, "A blank gene must not open an unfiltered search");
  for (const query of ["md1", "TP53", "NM_000546.6", "β-catenin & TP53"]) {
    form.querySelector('input[type="search"]').value = query;
    const destination = new URL(form.action);
    destination.search = new URLSearchParams(new browser.window.FormData(form)).toString();
    assert.equal(destination.origin, "https://www.abmgood.com");
    assert.equal(destination.pathname, "/search");
    assert.equal(destination.searchParams.get("query"), query);
    assert.deepEqual(destination.searchParams.getAll("fc_ids[]"), categories);
    assert.equal(destination.searchParams.has("brand"), false);
    assert.equal(form.checkValidity(), true);
  }
}

for (const path of ["crispr-cas9", "crispr-cas9-methods-tools", "crispr-cas9-sgrna-design"]) {
  const source = `https://info.abmgood.com/${path}`;
  const destination = new URL(internalizeAbmHref(source), pageUrl);
  assert.equal(destination.pathname, "/products/abm/resource");
  assert.equal(destination.searchParams.get("u"), source);
}

function render(html, products = [], services = []) {
  return new JSDOM(sanitizeAndStyle(html, "https://www.abmgood.com", "abm-landing", products, services)).window.document;
}

const casResources = render(`
  <h2>Cas Proteins &amp; CRISPR Screening</h2>
  <p>Visit our <a href="https://www.abmgood.com/crispr-cas9">knowledge base</a>.</p>
  <h3>Resources</h3><div><ul class="htmlcontent-home">
    <li class="col-sm-4"><a><img src="https://cdn.sanity.io/images/9b5twpc8/production/data.png" alt="Performance Data"></a><br><strong>Performance Data</strong></li>
    <li class="col-sm-4"><a><img src="https://cdn.sanity.io/images/9b5twpc8/production/workflow.png" alt="Workflow"></a><br><strong>Workflow</strong></li>
    <li class="col-sm-4"><a href="https://www.abmgood.com/crispr-cas9"><img src="https://cdn.sanity.io/images/9b5twpc8/production/kb.png" alt="Knowledge Base"></a><br><strong>Knowledge Base</strong></li>
  </ul></div>
`);
assert.equal(casResources.querySelectorAll('button[aria-haspopup="dialog"]').length, 2);
assert.equal(casResources.querySelectorAll('a[aria-label="CRISPR Cas9 Knowledge Base"]').length, 2);
for (const anchor of casResources.querySelectorAll('a[aria-label="CRISPR Cas9 Knowledge Base"]')) {
  const href = new URL(anchor.getAttribute("href"), pageUrl);
  assert.equal(href.pathname, "/products/abm/resource");
  assert.equal(href.searchParams.get("u"), "https://info.abmgood.com/crispr-cas9");
}
assert.equal(casResources.querySelector("dialog")?.getAttribute("aria-labelledby"), casResources.querySelector("dialog h3")?.id);
assert.equal(casResources.querySelectorAll(".abm-cas-resources br").length, 0);

assert.deepEqual(extractAbmTableCatalogNumbers(`
  <table><tr><th>Product Name</th><th>Cat.No.</th></tr>
  <tr><td>Missing vector</td><td>CIR001</td></tr>
  <tr><td>AAV control</td><td>By Serotype</td></tr></table>
`), ["CIR001"]);

const known = render(`
  <table><tr><th>Product Name</th><th>Cat.No.</th></tr>
  <tr><td>Known vector</td><td>K002</td></tr></table>
`, ["K002"]);
assert.equal(
  known.querySelector("td a")?.getAttribute("href"),
  "/products/abm/staged/product/K002?name=Known+vector&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
);

const missing = render(`
  <table><tr><th>Product Name</th><th>Cat.No.</th></tr>
  <tr><td><a href="/products/abm/resolve?title=Missing&amp;u=https%3A%2F%2Fwww.abmgood.com%2Fmissing.html">Missing vector</a></td>
  <td><a href="https://www.abmgood.com/missing.html">CIR001</a></td></tr></table>
`);
assert.equal(missing.querySelector("tr[data-abm-unresolved-sku='CIR001']") !== null, true);
assert.equal(missing.querySelector("td:nth-child(1) a")?.getAttribute("href")?.includes("u="), true);
assert.equal(missing.querySelector("td:nth-child(2) a"), null);

const missingCloningVector = render(`
  <table><tr><th>Cloning Vector</th><th>Cat. No.</th><th>Promoter</th></tr>
  <tr><td><a href="https://www.abmgood.com/vector/pAdeno">pAdeno</a></td>
  <td><a href="/products/abm/resolve?sku=A001">A001</a></td><td>CMV</td></tr></table>
`);
assert.equal(missingCloningVector.querySelector("td:nth-child(1) a")?.getAttribute("href"), "https://www.abmgood.com/vector/pAdeno");
assert.equal(missingCloningVector.querySelector("td:nth-child(2) a"), null);

const restoredCloningVector = render(`
  <table><tr><th>Cloning Vector</th><th>Cat. No.</th><th>Tag/Marker</th></tr>
  <tr><td><a href="https://www.abmgood.com/vector/pLenti-III-HA">pLenti-III-HA</a></td>
  <td><a href="https://www.abmgood.com/lenti-iii-ha-expression-vector-lv022.html">LV022</a></td><td>C-His, Puro</td></tr></table>
`, ["LV022"]);
assert.equal(restoredCloningVector.querySelector("td:nth-child(1) a")?.getAttribute("href"), "https://www.abmgood.com/vector/pLenti-III-HA");
assert.equal(
  restoredCloningVector.querySelector("td:nth-child(2) a")?.getAttribute("href"),
  "/products/abm/staged/product/LV022?name=pLenti-III-HA&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
);

const option = render(`
  <table><tr><th>Product Name</th><th>Cat.No.</th></tr>
  <tr><td>AAV control</td><td><a href="/products/abm/resolve?sku=By+Serotype">By Serotype</a></td></tr></table>
`);
assert.equal(option.querySelector("td:nth-child(2) a"), null);
assert.equal(option.querySelector("td:nth-child(2)")?.textContent?.trim(), "By Serotype");

const apoptosisVectors = render(`
  <table><tr><th>Product Name</th><th>Cat. No.</th><th>Titer</th></tr>
  <tr><td><a href="https://www.abmgood.com/CMV-Control-Apoptosis-Adenovirus-G3000.html">CMV Control Apoptosis Adenovirus</a></td><td>G3000</td><td>1 x 10^6 pfu/ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/Endothelial-Apoptosis-Adenovirus-G3001.html">Endothelial Apoptosis Adenovirus</a></td><td>G3001</td><td>1 x 10^6 pfu/ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/Epithelial-Apoptosis-Adenovirus-G3002.html">Epithelial Apoptosis Adenovirus</a></td><td>G3002</td><td>1 x 10^6 pfu/ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/Astrocyte-Apoptosis-Adenovirus-G3003.html">Astrocyte Apoptosis Adenovirus</a></td><td>G3003</td><td>1 x 10^6 pfu/ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/Fibroblast-Apoptosis-Adenovirus-G3004.html">Fibroblast Apoptosis Adenovirus</a></td><td>G3004</td><td>1 x 10^6 pfu/ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/Microglia-Apoptosis-Adenovirus-G3005.html">Microglia Apoptosis Adenovirus</a></td><td>G3005</td><td>1 x 10^6 pfu/ml</td></tr></table>
`, ["G3000", "G3001", "G3002", "G3003", "G3004", "G3005"]);
const apoptosisLinks = [...new Set(Array.from(apoptosisVectors.querySelectorAll("tbody a")).map((anchor) => anchor.getAttribute("href")))];
assert.deepEqual(apoptosisLinks, [
  "/products/abm/staged/product/G3000?name=CMV+Control+Apoptosis+Adenovirus&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
  "/products/abm/staged/product/G3001?name=Endothelial+Apoptosis+Adenovirus&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
  "/products/abm/staged/product/G3002?name=Epithelial+Apoptosis+Adenovirus&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
  "/products/abm/staged/product/G3003?name=Astrocyte+Apoptosis+Adenovirus&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
  "/products/abm/staged/product/G3004?name=Fibroblast+Apoptosis+Adenovirus&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
  "/products/abm/staged/product/G3005?name=Microglia+Apoptosis+Adenovirus&from=%2Fproducts%2Fabm%2Fgenetic-materials%2Fexpression-ready-libraries%2Fcontrol-vectors-and-viruses",
]);

const ipscReporters = render(`
  <table><tr><th>Product Name</th><th>Cat. No.</th><th>Quantity</th></tr>
  <tr><td><a href="https://www.abmgood.com/oct4-ecfp-reporter-adenovirus.html">Oct4 ECFP Reporter Adenovirus</a></td><td>000776A</td><td>1.0 ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/myc-eyfp-reporter-adenovirus.html">Myc EYFP Reporter Adenovirus</a></td><td>000774A</td><td>1.0 ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/eos-c-3-eip-adenovirus.html">EOS-C (3+)-EiP Adenovirus</a></td><td>000834A</td><td>1.0 ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/eos-s-4-eip-adenovirus.html">EOS-S (4+)-EiP Adenovirus</a></td><td>000835A</td><td>1.0 ml</td></tr>
  <tr><td><a href="https://www.abmgood.com/eos-lentiviral-vector-pl-sin-eos-c3-eip-lv028858.html">EOS Lentiviral Vector (PL-SIN-EOS-C(3)-EiP)</a></td><td>LV028858</td><td>1.0 µg DNA</td></tr>
  <tr><td><a href="https://www.abmgood.com/eos-lentiviral-vector-pl-sin-eos-s4-eip-lv028859.html">EOS Lentiviral Vector (PL-SIN-EOS-S(4)-EiP)</a></td><td>LV028859</td><td>1.0 µg DNA</td></tr></table>
`, ["000776A", "000774A", "000834A", "000835A", "LV028858", "LV028859"]);
const ipscSkus = ["000776A", "000774A", "000834A", "000835A", "LV028858", "LV028859"];
const ipscRows = Array.from(ipscReporters.querySelectorAll("tbody tr")).filter((row) => row.querySelector("td"));
assert.equal(ipscRows.length, ipscSkus.length);
ipscRows.forEach((row, index) => {
  const nameLink = row.querySelector("td:nth-child(1) a")?.getAttribute("href");
  const skuLink = row.querySelector("td:nth-child(2) a")?.getAttribute("href");
  assert.ok(nameLink?.startsWith(`/products/abm/staged/product/${ipscSkus[index]}?`));
  assert.equal(skuLink, nameLink, `iPSC product name and catalog number must route to the same detail for ${ipscSkus[index]}`);
});

const lentivirusBundlesHtml = `
  <table>
    <thead><tr><th>Product Name</th><th>Quantity</th><th></th><th></th><th>Bundle 1</th><th>Bundle 2</th><th>Individual Cat. No.</th></tr></thead>
    <tbody>
      <tr><td></td><td>Bundle Cat. No.</td>
        <td><a href="https://www.abmgood.com/qPCR-Lentivirus-Titer-Kit-ViralEntry-Bundle-LV900-G515.html">LV900-G515</a></td>
        <td><a href="https://www.abmgood.com/2nd-generation-packaging-mix-dnafectin-LV003-G2500.html">LV003-G2500</a></td>
        <td><a href="https://www.abmgood.com/2nd-Generation-Lentivirus-Bundle-1.html">Lenti-Bundle-1</a></td>
        <td><a href="https://www.abmgood.com/2nd-Generation-Lentivirus-Bundle-2.html">Lenti-Bundle-2</a></td>
        <td></td>
      </tr>
    </tbody>
  </table>
  <table>
    <thead><tr><th>Product Name</th><th>Quantity</th><th></th><th></th><th>Bundle 3</th><th>Bundle 4</th><th>Individual Cat. No.</th></tr></thead>
    <tbody>
      <tr><td></td><td>Bundle Cat. No.</td>
        <td><a href="https://www.abmgood.com/qPCR-Lentivirus-Titer-Kit-ViralEntry-Bundle-LV900-G515.html">LV900-G515</a></td>
        <td><a href="https://www.abmgood.com/3rd-generation-packaging-mix-dnafectin-LV053-G2500.html">LV053-G2500</a></td>
        <td><a href="https://www.abmgood.com/3rd-Generation-Lentivirus-Bundle-3.html">Lenti-Bundle-3</a></td>
        <td><a href="https://www.abmgood.com/3rd-Generation-Lentivirus-Bundle-4.html">Lenti-Bundle-4</a></td>
        <td></td>
      </tr>
    </tbody>
  </table>
`;
assert.deepEqual(extractAbmTableCatalogNumbers(lentivirusBundlesHtml), [
  "LV900-G515",
  "LV003-G2500",
  "Lenti-Bundle-1",
  "Lenti-Bundle-2",
  "LV053-G2500",
  "Lenti-Bundle-3",
  "Lenti-Bundle-4",
]);

const lentivirusBundles = render(lentivirusBundlesHtml, [
  "LV900-G515",
  "LV003-G2500",
  "Lenti-Bundle-1",
  "Lenti-Bundle-2",
  "LV053-G2500",
  "Lenti-Bundle-3",
  "Lenti-Bundle-4",
]);
const bundleStagedLinks = Array.from(lentivirusBundles.querySelectorAll("tbody a"))
  .map((anchor) => anchor.getAttribute("href"))
  .filter((href) => href?.startsWith("/products/abm/staged/product/"));
assert.equal(new Set(bundleStagedLinks).size, 7);

// Reproduce the migrated matrices: two blank but populated combo headers,
// nested source text colors, and a sparse footer left after price stripping.
for (const generation of [2, 3]) {
  const packagingSku = generation === 2 ? "LV003" : "LV053";
  const firstBundle = generation === 2 ? 1 : 3;
  const packageSkus = ["LV900-G515", `${packagingSku}-G2500`, `Lenti-Bundle-${firstBundle}`, `Lenti-Bundle-${firstBundle + 1}`];
  const checkRows = [
    ["Packaging Mix", "100 μg", "", "✔", "✔", "✔", packagingSku, ""],
    ["DNAfectin Plus", "1.0 ml", "", "✔", "✔", "✔", "G2500", ""],
    ["qPCR Lentivirus Titer Kit", "100 rxn", "✔", "", "✔", "✔", "LV900", ""],
    ["ViralEntry Transduction Enhancer", "1.0 ml", "✔", "", "", "✔", "G515", ""],
  ];
  const matrixHtml = `<table><thead><tr>
    <th>Product Name</th><th>Quantity</th><th></th><th></th>
    <th>Bundle ${firstBundle}</th><th>Bundle ${firstBundle + 1}<br><span style="color:black;background:yellow">Best Value</span></th>
    <th><span style="color:#7e8c8d">Individual Cat. No.</span></th><th>Individual Price</th>
    </tr></thead><tbody>
    ${checkRows.map((cells) => `<tr>${cells.map((value) => `<td>${value}</td>`).join("")}</tr>`).join("")}
    <tr><td></td><td><span style="color:white">Bundle Cat. No.</span></td>
    ${packageSkus.map((sku) => `<td>${sku}</td>`).join("")}<td></td><td></td></tr>
    <tr><td></td><td><span style="color:white">Bundle Price</span></td><td></td><td></td></tr>
    </tbody></table>`;

  for (const mode of ["abm-landing", "abm-detail"]) {
    const matrix = new JSDOM(sanitizeAndStyle(matrixHtml, "https://www.abmgood.com", mode, packageSkus)).window.document;
    const table = matrix.querySelector("table[data-itsbio-bundle-table]");
    assert.ok(table, `${generation}nd/rd generation matrix is recognized in ${mode}`);
    assert.deepEqual(Array.from(table.querySelectorAll("thead th")).map((cell) => cell.textContent.trim()), [
      "Product Name", "Quantity", packageSkus[0], packageSkus[1], `Bundle ${firstBundle}`, `Bundle ${firstBundle + 1}Best Value`, "Individual Cat. No.",
    ]);
    const bodyRows = Array.from(table.querySelectorAll("tbody tr"));
    assert.equal(bodyRows.length, 5);
    bodyRows.slice(0, 4).forEach((row, index) => {
      assert.deepEqual(Array.from(row.cells).map((cell) => cell.textContent.trim()), checkRows[index].slice(0, 7));
    });
    const catalogRow = bodyRows[4];
    assert.equal(catalogRow.cells[0].colSpan, 2);
    assert.equal(catalogRow.cells[0].textContent.trim(), "Bundle Cat. No.");
    assert.equal(catalogRow.querySelector("[style]"), null);
    assert.equal(Array.from(catalogRow.cells).reduce((sum, cell) => sum + cell.colSpan, 0), 7);
    assert.deepEqual(Array.from(catalogRow.querySelectorAll("a")).map((link) => link.getAttribute("href").split("?")[0]),
      packageSkus.map((sku) => `/products/abm/staged/product/${sku}`));
    assert.equal(/price/i.test(table.textContent), false);
  }
}

const viralKitProducts = [
  ["2nd Generation Packaging Mix", "LV003"],
  ["2nd Gen. Packaging Mix & DNAfectin Plus Combo Pack", "LV003-G2500"],
  ["3rd Generation Packaging Mix", "LV053"],
  ["3rd Gen. Packaging Mix & DNAfectin Plus Combo Pack", "LV053-G2500"],
  ["Retrovirus Packaging Mix", "E-510"],
  ["AAV Packaging Mix (Serotype 1)", "AAV1001"],
  ["AAV Packaging Mix (Serotype 2)", "AAV1002"],
  ["AAV Packaging Mix (Serotype 3)", "AAV1003"],
  ["AAV Packaging Mix (Serotype 4)", "AAV1004"],
  ["AAV Packaging Mix (Serotype 5)", "AAV1005"],
  ["AAV Packaging Mix (Serotype 6)", "AAV1006"],
  ["qPCR Lentivirus Titer Kit", "LV900"],
  ["qPCR AAV Titer Kit", "G931"],
  ["qPCR Retrovirus Titer Kit", "G949"],
  ["ViralEntry Transduction Enhancer", "G515"],
  ["AAViralEntry Transduction Enhancer", "G516"],
  ["Ultra-Pure Lentivirus Purification Kit", "LV998"],
  ["Speedy Lentivirus Purification Kit", "LV999"],
];
const viralKitHtml = `
  <table>
    <tr><th>Product Name</th><th>Cat. No.</th><th>Size</th></tr>
    ${viralKitProducts.map(([name, sku]) => `<tr><td><a href="https://www.abmgood.com/${sku}.html">${name}</a></td><td>${sku}</td><td>1</td></tr>`).join("")}
  </table>
`;
const viralKitDoc = render(viralKitHtml, viralKitProducts.map(([, sku]) => sku));
for (const [, sku] of viralKitProducts) {
  const row = Array.from(viralKitDoc.querySelectorAll("tr")).find((candidate) =>
    candidate.textContent?.includes(sku),
  );
  assert.ok(row, `missing rendered viral kit row ${sku}`);
  const hrefs = Array.from(row.querySelectorAll("a")).map((anchor) => anchor.getAttribute("href") || "");
  assert.equal(
    hrefs.some((href) => href.startsWith(`/products/abm/staged/product/${encodeURIComponent(sku)}`)),
    true,
    `viral kit ${sku} did not route to staged detail`,
  );
}

const enhancerImages = Array.from({ length: 11 }, (_, index) => `<img src="https://cdn.sanity.io/images/9b5twpc8/production/enhancer-${index}.png">`);
const enhancerHtml = `
  <div style="text-align:center">${enhancerImages[0]}</div>
  <div id="ProductList"><table><thead><tr><th>Product Name</th><th>Cat. No.</th><th>Application</th><th>Size</th><th>Price</th></tr></thead><tbody>
  <tr><td>ViralEntry Transduction Enhancer</td><td>G515</td><td>Lentivirus</td><td>1.0 ml</td><td>$185</td></tr>
  <tr><td>AAViralEntry Transduction Enhancer</td><td>G516</td><td>AAV</td><td>1.0 ml</td><td>$185</td></tr></tbody></table></div>
  <div id="ViralEntry"><p>Lentivirus results</p>${enhancerImages.slice(1, 6).join("")}</div>
  <div id="AAViralEntry"><p>AAV results</p>${enhancerImages.slice(6).join("")}</div>
  <div id="free_sample"><h3>Request a Free Sample</h3><p>Use the form below</p><form><input></form></div>
`;
for (const mode of ["abm-landing", "abm-detail"]) {
  const enhancer = new JSDOM(sanitizeAndStyle(enhancerHtml, "https://www.abmgood.com", mode, ["G515", "G516"])).window.document;
  assert.equal(enhancer.querySelectorAll("img").length, 11, "enhancer polish preserves all source images");
  assert.equal(enhancer.querySelector("img")?.classList.contains("itsbio-enhancer-guarantee"), true);
  assert.equal(enhancer.querySelectorAll("table[data-itsbio-enhancer-table] thead th").length, 4);
  assert.equal(enhancer.querySelector("#free_sample"), null, "do not retain instructions for a stripped sample form");
  assert.equal(enhancer.querySelector("#ViralEntry p")?.textContent, "Lentivirus results");
  assert.equal(enhancer.querySelector("#AAViralEntry p")?.textContent, "AAV results");
  assert.equal(enhancer.querySelectorAll("tbody a").length, 4);
}
const unrelatedSample = render(`<div id="free_sample"><p>Unrelated category content</p></div>`);
assert.equal(unrelatedSample.querySelector("#free_sample")?.textContent, "Unrelated category content");

const packagingPath = "genetic-materials/kits-for-viral-vectors/virus-packaging-dna-mixes";
const packagingSkus = ["LV003", "LV003-G2500", "LV053", "LV053-G2500", "E-510", "AAV1001", "AAV1002", "AAV1003", "AAV1004", "AAV1005", "AAV1006"];
const packagingBlocks = [
  { _key: "html", _type: "contentBlockHtml", html: `<p>Existing overview</p><div id="abm-category-section2"><h3>Products</h3><table id="table2"><thead><tr><th>Product Name</th><th>Cat. No.</th><th>Price</th></tr></thead><tbody>${packagingSkus.map(sku => `<tr><td>Product ${sku}</td><td>${sku}</td><td>$10</td></tr>`).join("")}</tbody></table></div>` },
  { _key: "resources", _type: "contentBlockResources", items: [{ title: "Existing resource", href: "https://info.abmgood.com/lentivirus" }] },
];
const restoredPackaging = restorePackagingMixesBlocks(packagingPath, packagingBlocks);
assert.deepEqual(restoredPackaging.map(block => block._type), ["contentBlockHtml", "contentBlockAbmPackagingVideo", "contentBlockResources", "contentBlockAbmPackagingPublications"]);
assert.deepEqual(restorePackagingMixesBlocks(packagingPath, restoredPackaging), restoredPackaging, "restoration does not duplicate sections");
assert.equal(restorePackagingMixesBlocks("genetic-materials/crispr", packagingBlocks), packagingBlocks, "other categories retain their content");
assert.equal(restoredPackaging[2], packagingBlocks[1], "the resource record is retained");
const resourceDestinations = ["crispr-cas9-introduction", "lentivirus-system", "adeno-associated-virus-aav", "adenovirus-system"];
const missingResourceBanners = restorePackagingMixesBlocks(packagingPath, [packagingBlocks[0], {
  _type: "contentBlockResources", items: resourceDestinations.map(path => ({ title: path, href: `https://info.abmgood.com/${path}` })),
}])[2];
assert.equal(missingResourceBanners.items.filter(item => item.imageUrl.startsWith("https://cdn.sanity.io/images/")).length, 4);
assert.deepEqual(missingResourceBanners.items.map(item => item.href), resourceDestinations.map(path => `https://info.abmgood.com/${path}`));
assert.equal(missingResourceBanners.items.every(item => item.imageFit === "contain"), true);
assert.equal(packagingBlocks[0].html.includes("data-itsbio-packaging-intro"), false, "the CMS input is not mutated");
const restoredPackagingDoc = render(restoredPackaging[0].html, packagingSkus);
assert.equal(restoredPackagingDoc.querySelector("details summary")?.textContent, "What Is a Viral Packaging Mix? ↓ (Click to expand)");
assert.equal(restoredPackagingDoc.querySelectorAll("table[data-itsbio-packaging-comparison] tbody tr").length, 5);
assert.equal(restoredPackagingDoc.querySelectorAll("table[data-itsbio-packaging-products] tbody tr").length, 11);
assert.equal(restoredPackagingDoc.querySelectorAll("table[data-itsbio-packaging-products] thead th").length, 2);
assert.equal(restoredPackagingDoc.querySelectorAll("table[data-itsbio-packaging-products] a").length, 22);
assert.match(restoredPackagingDoc.querySelector(".itsbio-packaging-workflow img")?.src, /35da2c880ee0ab3fe32ab098fd65f40934f3dc96/);

// Standalone JSX rendering uses the same components as the category route.
globalThis.React = React;
const guideModule = await import("../components/products/AbmViralKitGuide.tsx");
const Guide = guideModule.default.default || guideModule.default;
const titerModule = await import("../components/products/AbmTiterKitLanding.tsx");
const TiterLanding = titerModule.default.default || titerModule.default;
const titerDoc = new JSDOM(renderToStaticMarkup(React.createElement(TiterLanding))).window.document;
assert.deepEqual(Array.from(titerDoc.querySelectorAll("table thead th"), cell => cell.textContent), ["Product", "Cat. No.", "Viral System", "Method", "Size"]);
assert.deepEqual(Array.from(titerDoc.querySelectorAll("table tbody tr"), row => Array.from(row.cells, cell => cell.textContent)), [
  ["qPCR Lentivirus Titer Kit", "LV900", "Lentivirus", "RT-qPCR", "100 rxn"],
  ["qPCR AAV Titer Kit", "G931", "AAV", "qPCR", "100 rxn"],
  ["qPCR Retrovirus Titer Kit", "G949", "Retrovirus", "RT-qPCR", "100 rxn"],
]);
assert.equal(titerDoc.querySelectorAll("details").length, 6);
assert.equal(titerDoc.querySelectorAll(".data-grid img").length, 3);
assert.equal(titerDoc.querySelectorAll("img").length, 5);
assert.equal(titerDoc.querySelectorAll('a[href^="https://doi.org/"]').length, 3);
assert.equal(titerDoc.querySelectorAll('a[href^="/products/abm/staged/product/"]').length, 9);
assert.equal(titerDoc.querySelectorAll('a[data-titer-preview]').length, 3);
assert.equal(titerDoc.querySelectorAll('script,iframe,form,.product-price').length, 0);
assert.equal(titerDoc.querySelectorAll('main').length, 0, 'the embedded category must not nest a main landmark');
assert.equal(titerDoc.querySelector('.data-grid img')?.getAttribute('src'), '/images/abm/titer-workflow-time.png');
for (const anchor of titerDoc.querySelectorAll('a[href^="#"]')) {
  assert.ok(titerDoc.getElementById(anchor.getAttribute("href").slice(1)), "in-page navigation has a destination");
}
assert.equal(renderToStaticMarkup(React.createElement(Guide, { path: titerModule.TITER_PATH, position: "before", sourceHtml: "" })), "", "the obsolete titer comparison is removed");
assert.equal(renderToStaticMarkup(React.createElement(Guide, { path: titerModule.TITER_PATH, position: "after", sourceHtml: "" })), "", "the obsolete titer FAQ is removed");
const mediaModule = await import("../components/products/AbmPackagingMedia.tsx");
const packagingFaq = new JSDOM(renderToStaticMarkup(React.createElement(Guide, { path: packagingPath, position: "after", sourceHtml: restoredPackaging[0].html }))).window.document;
assert.equal(packagingFaq.querySelectorAll("details").length, 20, "all supplier FAQ topics are represented");
const packagingVideo = new JSDOM(renderToStaticMarkup(React.createElement(mediaModule.AbmPackagingVideo))).window.document;
assert.equal(packagingVideo.querySelector("iframe")?.src, "https://www.youtube.com/embed/LzgsgVO5WYI");
const packagingPubs = new JSDOM(renderToStaticMarkup(React.createElement(mediaModule.AbmPackagingPublications))).window.document;
assert.equal(packagingPubs.querySelectorAll("article").length, 3);
assert.equal(packagingPubs.querySelectorAll('a[href^="https://doi.org/"]').length, 3);

const cas9 = render(`
  <h1>Cas9 Expression Vectors and Viruses</h1>
  <table><tr><th>Product Name</th><th>Vector Map</th><th>Cat.No.</th></tr>
  <tr><td><a href="https://www.abmgood.com/CRISPR-Knockout-Lentivirus-Library.html">All-in-One</a></td>
  <td><a href="https://www.abmgood.com/vector/pLenti-U6-sgRNA">View</a></td>
  <td><a href="https://www.abmgood.com/crispr-knockout-library.html">C442</a></td></tr>
  <tr><td><a href="https://www.abmgood.com/Custom-Multiplex-sgRNA-Vector.html">Multiplexed sgRNAs</a></td>
  <td><a href="https://www.abmgood.com/vector/pLenti-Multi-sgRNA-PGK-Neo">View</a></td>
  <td><a href="/products/abm/resolve?sku=C420">C420</a></td></tr></table>
`, [], ["C442"]);
const cas9Links = Array.from(cas9.querySelectorAll("a")).map((anchor) => anchor.getAttribute("href"));
assert.equal(cas9Links[0]?.startsWith("/products/abm/legacy?u="), true);
assert.equal(cas9Links[1], "https://www.abmgood.com/vector/pLenti-U6-sgRNA");
assert.equal(cas9Links[2], "/products/abm/genetic-materials/crispr/crispr-ko-vectors-and-virus");
assert.equal(cas9Links[3]?.includes("Custom-Multiplex-sgRNA-Vector.html"), true);
assert.equal(cas9Links[4], "https://www.abmgood.com/vector/pLenti-Multi-sgRNA-PGK-Neo");
assert.equal(cas9Links[5], cas9Links[3]);

console.log("ABM vector table link regression checks passed.");
