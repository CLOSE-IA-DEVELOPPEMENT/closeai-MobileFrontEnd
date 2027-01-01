const MAX_LONG_SIDE = 2000;

// La plus grande taille 4:3 (celle du capteur, donc du même cadrage que l'aperçu) qui reste raisonnable :
// une photo de 50 Mpx saturerait la mémoire d'un téléphone d'entrée de gamme.
export function choosePictureSize(sizes: string[]): string | undefined {
  return sizes
    .map((size) => ({ size, sides: size.split('x').map(Number).sort((a, b) => b - a) }))
    .filter(({ sides: [long, short] }) => short > 0 && long <= MAX_LONG_SIDE && Math.abs(long / short - 4 / 3) < 0.02)
    .sort((a, b) => b.sides[0] - a.sides[0])[0]?.size;
}
