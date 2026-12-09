import { test } from "node:test";
import assert from "node:assert/strict";
import {
  captureError,
  pdfUrlError,
  followupDateError,
} from "../src/lib/crm.ts";
test("ebook validates contact fields and requires explicit privacy acknowledgement", () => {
  assert.ok(captureError("email", "incompleto@"));
  assert.equal(captureError("email", "pessoa@example.com"), null);
  assert.ok(captureError("name", "A"));
  assert.ok(captureError("name", "a".repeat(101)));
  assert.ok(captureError("phone", ""));
  assert.ok(captureError("phone", "telefone"));
  assert.ok(captureError("privacy", ""));
  assert.equal(captureError("privacy", "yes"), null);
  assert.ok(captureError("area", "Área inexistente"));
});
test("ebook file links only accept public HTTPS URLs without embedded credentials", () => {
  for (const url of [
    "javascript:alert(1)",
    "data:text/plain,test",
    "http://example.com/a.pdf",
    "https://user:password@example.com/a.pdf",
  ])
    assert.ok(pdfUrlError(url));
  assert.equal(pdfUrlError("https://example.com/a.pdf"), null);
  assert.equal(pdfUrlError(""), null); // empty is allowed only while disabled; the route enforces activation.
});
test("follow-up dates reject impossible dates without normalizing into a later month", () => {
  assert.ok(followupDateError("2026-02-31"));
  assert.ok(followupDateError("2026-02-29"));
  assert.equal(followupDateError("2028-02-29"), null);
  assert.ok(followupDateError("amanhã"));
  assert.equal(followupDateError(""), null);
});

test("community requires a usable WhatsApp and supports the requested chaplaincy areas", async () => {
  const { communityCaptureError, AREAS } = await import('../src/lib/crm.ts');
  for (const phone of ['', '        ', '--------', '(11) abcdef', '1234567']) assert.ok(communityCaptureError('phone',phone));
  assert.equal(communityCaptureError('phone','+55 (11) 99999-1234'),null);
  for (const area of ['Hospitalar','Escolar','Empresarial','Atípica','Urbana','Assistencial','Veterinária','Prisional','Militar']) {
    assert.ok(AREAS.includes(area));
    assert.equal(communityCaptureError('area',area),null);
  }
  assert.ok(communityCaptureError('privacy',''));
  assert.ok(communityCaptureError('email','invalido'));
});

test("both capture forms require all three valid contact fields", async () => {
  const {contactReady} = await import('../src/lib/crm.ts');
  const valid = {name:'Pessoa Teste', email:'teste@example.com', phone:'(11) 99999-1234'};
  assert.equal(contactReady(valid),true);
  for(const key of ['name','email','phone']) for(const value of ['', ' ', 'x'])
    assert.equal(contactReady({...valid,[key]:value}),false);
});
test("CRM confirms stored email without returning the address", async () => {
  const {contactForBrowser} = await import('../src/lib/crm.ts');
  const result = contactForBrowser({id:1,email:'teste@example.com',name:'Teste'});
  assert.equal(result.emailRegistered,true);
  assert.equal('email' in result,false);
  assert.equal(contactForBrowser({email:null}).emailRegistered,false);
});
