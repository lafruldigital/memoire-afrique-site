import { reussir } from './boutons';
import { commencerPar, motDeFin, tirer } from './tirage';

const quiz = document.querySelector<HTMLElement>('.quiz');
if (quiz) {
  const $ = <T extends HTMLElement>(s: string, d: ParentNode = quiz) => d.querySelector<T>(s)!;
  const liste = $('.questions'), fil = $('.fil-score'), avancement = $('.avancement'), fin = $('.fin'), etat = $('.fin .etat');
  const toutes = [...liste.querySelectorAll<HTMLElement>('.question')].map((el) => ({ el, reponse: el.dataset.reponse! }));
  let partie: typeof toutes = [], rang = 0, score = 0;
  let affichee = toutes.find((q) => !q.el.hidden); // choisie par la page avant l'affichage

  const retendre = () => dispatchEvent(new Event('refaire-3d')); // le tissu 3D suit la page

  function montrer(viser: boolean) {
    toutes.forEach((q) => (q.el.hidden = q !== partie[rang]));
    avancement.textContent = `Question ${rang + 1} sur ${partie.length}`;
    [...fil.children].forEach((n, i) => n.classList.toggle('ici', i === rang));
    if (viser) { $('h2', partie[rang]!.el).focus({ preventScroll: true }); quiz!.scrollIntoView({ block: 'start' }); }
    retendre();
  }
  function commencer(viser = false) {
    partie = tirer(toutes, Number(quiz!.dataset.partie));
    if (affichee) partie = commencerPar(partie, affichee);
    affichee = undefined;
    rang = score = 0;
    for (const { el } of toutes) {
      $('.choix', el).querySelectorAll('button').forEach((b) => { b.removeAttribute('aria-disabled'); b.className = ''; });
      $<HTMLDetailsElement>('details', el).open = false;
      $('.suivante', el).hidden = true;
      $('.bilan', el).textContent = '';
    }
    fil.replaceChildren(...partie.map(() => document.createElement('i')));
    fin.hidden = true;
    liste.hidden = false;
    fil.hidden = avancement.hidden = false;
    montrer(viser);
  }
  function repondre(bouton: HTMLButtonElement) {
    const { el, reponse } = partie[rang]!;
    if (bouton.hasAttribute('aria-disabled')) return;
    const juste = bouton.dataset.choix === reponse;
    if (juste) score++;
    $('.choix', el).querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.setAttribute('aria-disabled', 'true');
      b.classList.toggle('bonne', b.dataset.choix === reponse);
      b.classList.toggle('choisie', b === bouton);
    });
    fil.children[rang]!.classList.add(juste ? 'juste' : 'faux');
    $('.bilan', el).textContent = juste ? 'Bonne réponse.' : 'Ce n’est pas la bonne réponse.';
    $<HTMLDetailsElement>('details', el).open = true;
    const suite = $<HTMLButtonElement>('.suivante', el);
    suite.textContent = rang + 1 < partie.length ? 'Question suivante' : 'Voir mon score';
    suite.hidden = false;
    retendre();
    dispatchEvent(new CustomEvent('quiz-reponse', { detail: juste }));
    suite.scrollIntoView({ block: 'nearest', behavior: document.documentElement.classList.contains('calme') ? 'auto' : 'smooth' });
    avancement.textContent = `Question ${rang + 1} sur ${partie.length}. ${juste ? 'Bonne réponse.' : 'Ce n’est pas la bonne réponse.'}`;
  }
  function finir() {
    liste.hidden = true;
    avancement.hidden = true;
    [...fil.children].forEach((n) => n.classList.remove('ici'));
    fin.hidden = false;
    etat.textContent = '';
    $('#titre-fin .mot').textContent = `${score} sur ${partie.length}`;
    $('.mot-fin').textContent = motDeFin(score, partie.length);
    $<HTMLAnchorElement>('.whatsapp').href = `https://wa.me/?text=${encodeURIComponent(phrase())}`;
    $('#titre-fin').focus({ preventScroll: true });
    quiz!.scrollIntoView({ block: 'start' });
    retendre();
  }
  const phrase = () => `J’ai ${score} bonne${score > 1 ? 's' : ''} réponse${score > 1 ? 's' : ''} sur ${partie.length} au quiz « Mythe ou réalité ? » de Mémoire d’Afrique. Et vous ?\n${quiz!.dataset.adresse}`;

  liste.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (b?.dataset.choix) repondre(b);
    else if (b?.classList.contains('suivante')) { if (++rang < partie.length) montrer(true); else finir(); }
  });
  $('.recommencer').addEventListener('click', () => commencer(true));
  $('.copier').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(phrase()); etat.textContent = 'Score copié.'; reussir($('.copier'), 'Score copié'); }
    catch { etat.textContent = phrase(); }
  });
  commencer();
}
