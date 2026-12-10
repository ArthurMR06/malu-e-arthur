// Utilitário para carregar e desenhar os sprites de Our Pink World.
// Cada folha possui 3 colunas x 4 linhas; cada quadro mede 144 x 240 px.

export const SPRITE_SIZE = Object.freeze({ width: 144, height: 240 });

export const CHARACTER_SPRITES = Object.freeze({
  maluCrianca: new URL('../assets/personagens/malu-crianca.png', import.meta.url).href,
  arthurCrianca: new URL('../assets/personagens/arthur-crianca.png', import.meta.url).href,
  maluAdulta: new URL('../assets/personagens/malu-adulta.png', import.meta.url).href,
  arthurAdulto: new URL('../assets/personagens/arthur-adulto.png', import.meta.url).href
});

export const SPRITE_DIRECTIONS = Object.freeze({
  frente: 0,
  esquerda: 1,
  direita: 2,
  costas: 3
});

const imageCache = new Map();

/** Carrega uma folha de sprites uma única vez e reutiliza a imagem em chamadas futuras. */
export function loadCharacterSprite(characterName) {
  const source = CHARACTER_SPRITES[characterName];
  if (!source) {
    return Promise.reject(new Error(`Personagem desconhecido: ${characterName}`));
  }

  if (imageCache.has(characterName)) return imageCache.get(characterName);

  const promise = new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Não foi possível carregar: ${source}`));
    image.src = source;
  });

  imageCache.set(characterName, promise);
  return promise;
}

/**
 * Desenha um quadro da folha em um Canvas.
 * direction: 'frente', 'esquerda', 'direita' ou 'costas'.
 * variation: 0, 1 ou 2 (as três variações de cada direção).
 * scale: tamanho multiplicador, por exemplo 2 para dobrar o tamanho.
 */
export function drawCharacterFrame(
  context,
  image,
  x,
  y,
  { direction = 'frente', variation = 0, scale = 1 } = {}
) {
  const row = typeof direction === 'number'
    ? direction
    : SPRITE_DIRECTIONS[direction];

  if (!Number.isInteger(row) || row < 0 || row > 3) {
    throw new RangeError('Direção inválida. Use frente, esquerda, direita ou costas.');
  }
  if (!Number.isInteger(variation) || variation < 0 || variation > 2) {
    throw new RangeError('Variação inválida. Use 0, 1 ou 2.');
  }
  if (!(scale > 0)) throw new RangeError('A escala deve ser maior que zero.');

  const sourceX = variation * SPRITE_SIZE.width;
  const sourceY = row * SPRITE_SIZE.height;
  const destinationWidth = SPRITE_SIZE.width * scale;
  const destinationHeight = SPRITE_SIZE.height * scale;

  context.imageSmoothingEnabled = false;
  context.drawImage(
    image,
    sourceX, sourceY, SPRITE_SIZE.width, SPRITE_SIZE.height,
    x, y, destinationWidth, destinationHeight
  );
}
