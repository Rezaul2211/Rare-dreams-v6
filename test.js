const list = [];
const addUnique = (img) => {
  if (img && typeof img === 'string' && img.trim()) {
    const clean = img.trim();
    if (clean.includes('_color_')) {
      const baseVariant = clean.replace('_color_', '_');
      if (list.includes(baseVariant)) return;
    }
    if (!list.includes(clean)) list.push(clean);
  }
};
addUnique('/uploads/products/3v39bPvJVmeJjJHz7n94_0.jpg');
addUnique('/uploads/products/3v39bPvJVmeJjJHz7n94_1.jpg');
addUnique('/uploads/products/3v39bPvJVmeJjJHz7n94_2.jpg');
console.log(list);
