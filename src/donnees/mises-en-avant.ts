import { getCollection } from 'astro:content';
import { AVEC_DEMONSTRATION, typo } from './episodes';
import { jourParis } from './votes';

/** Les mises en avant actives ou proches : le navigateur vérifie la date, même si le site n'a pas été reconstruit. */
export async function lireMisesEnAvant() {
  const jour = jourParis(new Date()), bientot = jourParis(new Date(Date.now() + 3 * 86_400_000));
  return (await getCollection('misesEnAvant'))
    .filter(({ data: m }) => !m.brouillon && (AVEC_DEMONSTRATION || !m.demonstration) && m.au >= jour && m.du <= bientot)
    .sort((a, b) => a.data.du.localeCompare(b.data.du))
    .map(({ id, data: m }) => ({ id, titre: typo(m.titre), texte: typo(m.texte), du: m.du, au: m.au, lien: m.lien, libelle: m.libelle && typo(m.libelle), active: m.du <= jour }));
}
