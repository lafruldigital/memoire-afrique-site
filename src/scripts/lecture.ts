// Le fil de lecture : dans le sommaire, la navette suit la partie que vous lisez.
const liens = [...document.querySelectorAll<HTMLAnchorElement>('.page-lecture nav a[href^="#"]')];
const parties = liens.map((l) => document.getElementById(l.hash.slice(1))!).filter(Boolean);
let ici = -1, demande = 0;
function suivre() {
  demande = 0;
  const seuil = innerHeight * 0.38, bas = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  let n = 0;
  parties.forEach((p, i) => { if (p.getBoundingClientRect().top < seuil) n = i; });
  if (bas && parties.at(-1)!.getBoundingClientRect().top < innerHeight) n = parties.length - 1;
  if (n === ici) return;
  liens[ici]?.removeAttribute('aria-current');
  ici = n;
  const l = liens[n]!, li = l.parentElement!;
  l.setAttribute('aria-current', 'location');
  li.parentElement!.style.setProperty('--ici', `${li.offsetTop + li.offsetHeight / 2 - 17}px`);
}
if (parties.length) {
  const demander = () => { demande ||= requestAnimationFrame(suivre); };
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', () => { ici = -1; demander(); });
  demander();
}
export {};
