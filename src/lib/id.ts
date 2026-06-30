/** 衝突しにくい短い ID を生成する。 */
export function nid(): string {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  );
}
