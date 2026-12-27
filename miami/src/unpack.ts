// Some hosts serve only the kinds of file they know, and a sea floor or a 3D model is not one of them. For such a host tools/pack.mjs keeps those files as text and says so in
// the page; this puts them back. Whoever asks for `ski.glb` gets it, however it travelled.
type Bytes = Uint8Array<ArrayBuffer>;

function fromText(t: string): Bytes {
  const quick = (Uint8Array as unknown as { fromBase64?(s: string): Bytes }).fromBase64;
  if (quick) return quick.call(Uint8Array, t);
  const s = atob(t), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function unpack() {
  const kinds = document.querySelector('meta[name=packed]')?.getAttribute('content')?.split(' ');
  if (!kinds) return;
  const plain = window.fetch.bind(window);
  window.fetch = async (what, how) => {
    const url = typeof what === 'string' ? what : what instanceof URL ? what.href : what.url;
    if (url.startsWith('blob:') || url.startsWith('data:') || !kinds.some(k => url.endsWith('.' + k))) return plain(what, how);
    const r = await plain(url + '.txt', how);
    if (!r.ok) return r;
    const b = fromText(await r.text());
    return new Response(b, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(b.length) } });
  };
}
