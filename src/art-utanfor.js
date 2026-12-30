// ============================================================================
// Pluggporten – konst som når lite utanför sin viewBox (#981)
// ----------------------------------------------------------------------------
// Webbläsaren skär av allt utanför en <svg>. Konst med `utanfor: true` i sitt
// register (WEARABLES, CHARACTERS, ITEMS) ritas hel i stället: tofsen, plymen,
// bygeln och renens horn. En högre viewBox hade gjort plagget mindre och flyttat
// det i sin slot-box; så här sitter det kvar på pricken.
// ============================================================================

/** Attributet till <svg …> för en post i registret, "" när inget sticker ut. */
export const utanforAttr = (konst) => (konst && konst.utanfor ? ' overflow="visible"' : "");
