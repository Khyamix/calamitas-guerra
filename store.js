// Camada de dados da mesa: Firebase (online) ou memória do navegador (teste sozinho).
// Estado público: documento guerra/{codigo}. Estado secreto de cada jogador: guerra/{codigo}/privado/{uid},
// que as regras do Firestore só deixam o próprio dono ler.
export const APAGAR = { __apagar: true };

function aplicar(obj, caminho, valor) {
  const partes = caminho.split('.');
  let o = obj;
  for (let i = 0; i < partes.length - 1; i++) {
    if (typeof o[partes[i]] !== 'object' || o[partes[i]] === null) o[partes[i]] = {};
    o = o[partes[i]];
  }
  const ult = partes[partes.length - 1];
  if (valor === APAGAR) delete o[ult]; else o[ult] = JSON.parse(JSON.stringify(valor));
}

export function lojaLocal() {
  const chave = 'guerra-local-v1';
  let dados = {};
  try { dados = JSON.parse(localStorage.getItem(chave) || '{}'); } catch (e) { dados = {}; }
  const ouvintes = {};
  const salvar = () => { try { localStorage.setItem(chave, JSON.stringify(dados)); } catch (e) { /* sem armazenamento */ } };
  const avisar = (k) => { (ouvintes[k] || []).forEach((cb) => queueMicrotask(() => cb(JSON.parse(JSON.stringify(dados[k] || null))))); salvar(); };
  const ouvir = (k, cb) => { (ouvintes[k] = ouvintes[k] || []).push(cb); queueMicrotask(() => cb(JSON.parse(JSON.stringify(dados[k] || null)))); return () => { ouvintes[k] = ouvintes[k].filter((x) => x !== cb); }; };
  let uid = 'local-insetos';
  return {
    modo: 'local',
    get uid() { return uid; },
    trocarUid(novo) { uid = novo; },
    lerTodosPrivados: true,
    async existe(cod) { return !!dados['g/' + cod]; },
    async criar(cod, inicial) { dados['g/' + cod] = JSON.parse(JSON.stringify(inicial)); avisar('g/' + cod); },
    ouvir: (cod, cb) => ouvir('g/' + cod, cb),
    async atualizar(cod, patch) { const d = dados['g/' + cod]; if (!d) return; for (const [k, v] of Object.entries(patch)) aplicar(d, k, v); avisar('g/' + cod); },
    ouvirPrivado: (cod, quem, cb) => ouvir('p/' + cod + '/' + quem, cb),
    async lerPrivado(cod, quem) { return JSON.parse(JSON.stringify(dados['p/' + cod + '/' + quem] || null)); },
    async criarPrivado(cod, quem, inicial) { dados['p/' + cod + '/' + quem] = JSON.parse(JSON.stringify(inicial)); avisar('p/' + cod + '/' + quem); },
    async atualizarPrivado(cod, quem, patch) { const k = 'p/' + cod + '/' + quem; const d = dados[k] || (dados[k] = {}); for (const [c, v] of Object.entries(patch)) aplicar(d, c, v); avisar(k); },
    async apagarTudo() { dados = {}; salvar(); },
  };
}

export async function lojaFirebase() {
  const V = '10.12.2';
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const { getAuth, signInAnonymously, onAuthStateChanged } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
  const F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const { FIREBASE_CONFIG } = await import('./firebase-config.js');
  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = F.getFirestore(app);
  const usuario = await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('tempo esgotado no login')), 15000);
    onAuthStateChanged(auth, (u) => { if (u) { clearTimeout(t); res(u); } });
    signInAnonymously(auth).catch((e) => { clearTimeout(t); rej(e); });
  });
  const conv = (patch) => { const o = {}; for (const [k, v] of Object.entries(patch)) o[k] = v === APAGAR ? F.deleteField() : v; return o; };
  const ref = (cod) => F.doc(db, 'guerra', cod);
  const pref = (cod, quem) => F.doc(db, 'guerra', cod, 'privado', quem);
  return {
    modo: 'online',
    uid: usuario.uid,
    lerTodosPrivados: false,
    async existe(cod) { return (await F.getDoc(ref(cod))).exists(); },
    async criar(cod, inicial) { await F.setDoc(ref(cod), inicial); },
    ouvir(cod, cb) { return F.onSnapshot(ref(cod), (s) => cb(s.exists() ? s.data() : null), (e) => { console.error(e); cb(null); }); },
    async atualizar(cod, patch) { await F.updateDoc(ref(cod), conv(patch)); },
    ouvirPrivado(cod, quem, cb) { return F.onSnapshot(pref(cod, quem), (s) => cb(s.exists() ? s.data() : null), (e) => console.error(e)); },
    async lerPrivado(cod, quem) { const s = await F.getDoc(pref(cod, quem)); return s.exists() ? s.data() : null; },
    async criarPrivado(cod, quem, inicial) { await F.setDoc(pref(cod, quem), inicial); },
    async atualizarPrivado(cod, quem, patch) { await F.updateDoc(pref(cod, quem), conv(patch)); },
  };
}
