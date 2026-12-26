// Live catalogue. Update availability when an item sells out, then republish the site and payment server.
// Edit each block here to change the store. Use a unique, permanent id.
// Enter the original price in whole rupees. Set discountPercent to 5–30, or 0 to end a sale.
// Discounts were randomly assigned once. Keep them fixed across shoppers and refreshes.
// The first colour is shown. Stock rows match the colours, columns match sizes.
// Initial quantities are per combination. Only append choices to keep SKU numbers stable.
// The hosted store deducts orders from these opening balances.
// Change "newArrival" and "featured" to choose the homepage and New Arrivals items.
// Approved feedback is fetched from the hosted review service. Keep reviews out of this file.
// This limit applies per piece, even when a customer adds a coupon.
// Round the maximum saving down so a whole-rupee price never exceeds the limit.
const SALE_LIMIT = 30;
function maxSaving(original) {
  return Math.floor(original * SALE_LIMIT / 100);
}
const products = [
  {
    id: 1, verified: true, availability: "InStock", name: "Rana Goldwork Bandhgala", price: 189999, discountPercent: 18,
    category: "Men", collection: "The Royal Edit", image: "images/men-1.webp", shareImage: "images/share/rr-1.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Gold vines frame a fitted jacket with a stand collar and a single row of decorative buttons.", newArrival: true, featured: true
  },
  {
    id: 2, verified: true, availability: "InStock", name: "Noor Silk Saree", price: 249999, discountPercent: 12,
    category: "Women", collection: "The Wedding Edit", image: "images/women-1.webp", shareImage: "images/share/rr-2.jpg",
    colours: ["Champagne","Black","Ivory","Navy"], sizes: ["One size"],
    stock: [[4],[1],[3],[5]],
    description: "An intricately embroidered border follows the drape of luminous champagne silk.", newArrival: true, featured: true
  },
  {
    id: 3, verified: true, availability: "InStock", name: "Noor Top Handle Bag", price: 129999, discountPercent: 14,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-1.webp", shareImage: "images/share/rr-3.jpg",
    colours: ["Black"], sizes: ["One size"],
    stock: [[2]],
    description: "A structured silhouette with a curved top handle and a gold floral clasp.", newArrival: true, featured: true
  },
  {
    id: 4, verified: true, availability: "InStock", name: "Crest Velvet Loafers", price: 64999, discountPercent: 9,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-1.webp", shareImage: "images/share/rr-4.jpg",
    colours: ["Black"], sizes: ["6","7","8","9","10","11"],
    stock: [[5,3,1,4,2,5]],
    description: "Gold floral embroidery highlights a low black loafer with a rounded toe.", newArrival: true, featured: true
  },
  {
    id: 5, verified: true, availability: "InStock", name: "Yuvraj Sherwani", price: 56999, discountPercent: 7,
    category: "Kids", collection: "Little Royals", image: "images/kids-1.webp", shareImage: "images/share/rr-5.jpg",
    colours: ["Ivory","Blush","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[3,1,4,2],[5,3,1,4],[2,5,3,1],[4,2,5,3]],
    description: "A long buttoned coat with soft gold motifs, styled with ivory trousers.", newArrival: true, featured: false
  },
  {
    id: 6, verified: true, availability: "InStock", name: "Zeenat Velvet Blazer", price: 165999, discountPercent: 9,
    category: "Women", collection: "After Dark", image: "images/evening-1.webp", shareImage: "images/share/rr-6.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Gold embroidery across the shoulders and lapels of a tailored evening blazer.", newArrival: true, featured: false
  },
  {
    id: 7, verified: true, availability: "InStock", name: "Arav Nehru Waistcoat", price: 54999, discountPercent: 8,
    category: "Men", collection: "The Royal Edit", image: "images/men-2.webp", shareImage: "images/share/rr-7.jpg",
    colours: ["Olive","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A textured olive waistcoat over a pale kurta gives the set its quiet contrast.", newArrival: true, featured: false
  },
  {
    id: 8, verified: true, availability: "InStock", name: "Zoya Velvet Lehenga", price: 499999, discountPercent: 7,
    category: "Women", collection: "The Wedding Edit", image: "images/women-2.webp", shareImage: "images/share/rr-8.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "A sweeping velvet skirt with gold floral medallions and a matching dupatta.", newArrival: true, featured: false
  },
  {
    id: 9, verified: true, availability: "InStock", name: "Jahan Pearl Jhumkas", price: 189999, discountPercent: 12,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-2.webp", shareImage: "images/share/rr-9.jpg",
    colours: ["Gold"], sizes: ["One size"],
    stock: [[5]],
    description: "Rows of pearl drops frame bell-shaped earrings with floral studs.", newArrival: true, featured: false
  },
  {
    id: 10, verified: true, availability: "InStock", name: "Chand Embroidered Juttis", price: 38999, discountPercent: 19,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-2.webp", shareImage: "images/share/rr-10.jpg",
    colours: ["Ivory"], sizes: ["3","4","5","6","7","8"],
    stock: [[3,1,4,2,5,3]],
    description: "Tiny gold blossoms decorate a pair of ivory flats.", newArrival: true, featured: false
  },
  {
    id: 11, verified: true, availability: "InStock", name: "Gulmini Anarkali", price: 47999, discountPercent: 15,
    category: "Kids", collection: "Little Royals", image: "images/kids-2.webp", shareImage: "images/share/rr-11.jpg",
    colours: ["Pink","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[1,4,2,5],[3,1,4,2],[5,3,1,4],[2,5,3,1]],
    description: "A full skirt with embroidered edging and a sheer pink dupatta.", newArrival: true, featured: true
  },
  {
    id: 12, verified: true, availability: "InStock", name: "Arjun Dinner Jacket", price: 139999, discountPercent: 7,
    category: "Men", collection: "After Dark", image: "images/evening-2.webp", shareImage: "images/share/rr-12.jpg",
    colours: ["Ivory","Blush","Black","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A pale double-breasted jacket with contrasting buttons and a dark bow tie.", newArrival: true, featured: false
  },
  {
    id: 13, verified: true, availability: "InStock", name: "Neel Silk Sherwani", price: 165999, discountPercent: 21,
    category: "Men", collection: "The Wedding Edit", image: "images/men-3.webp", shareImage: "images/share/rr-13.jpg",
    colours: ["Blue","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "A tonal woven pattern catches the light along the high neckline.", newArrival: true, featured: false
  },
  {
    id: 14, verified: true, availability: "InStock", name: "Zehra Embroidered Gown", price: 329999, discountPercent: 10,
    category: "Women", collection: "The Royal Edit", image: "images/women-3.webp", shareImage: "images/share/rr-14.jpg",
    colours: ["Emerald","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "A full green skirt and a fitted bodice are scattered with tiny gold details.", newArrival: true, featured: false
  },
  {
    id: 15, verified: true, availability: "InStock", name: "Buta Pocket Square", price: 29999, discountPercent: 21,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-3.webp", shareImage: "images/share/rr-15.jpg",
    colours: ["Burgundy"], sizes: ["One size"],
    stock: [[3]],
    description: "A fine gold vine winds across a wine-coloured pocket square.", newArrival: true, featured: false
  },
  {
    id: 16, verified: true, availability: "InStock", name: "Rathore Buckle Loafers", price: 57999, discountPercent: 5,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-3.webp", shareImage: "images/share/rr-16.jpg",
    colours: ["Brown"], sizes: ["6","7","8","9","10","11"],
    stock: [[1,4,2,5,3,1]],
    description: "A burnished finish with a single strap and a square buckle.", newArrival: true, featured: false
  },
  {
    id: 17, verified: true, availability: "InStock", name: "Aadi Bandhgala", price: 49999, discountPercent: 27,
    category: "Kids", collection: "Little Royals", image: "images/kids-3.webp", shareImage: "images/share/rr-17.jpg",
    colours: ["Navy","Ivory","Black","Burgundy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[4,2,5,3],[1,4,2,5],[3,1,4,2],[5,3,1,4]],
    description: "A smart stand collar with gold buttons and a neat pocket square.", newArrival: true, featured: false
  },
  {
    id: 18, verified: true, availability: "InStock", name: "Mahal Bridal Set", price: 1199999, discountPercent: 15,
    category: "Women", collection: "After Dark", image: "images/evening-3.webp", shareImage: "images/share/rr-18.jpg",
    colours: ["Gold","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "Jewelled detailing covers a luminous skirt, blouse and matching veil.", newArrival: true, featured: false
  },
  {
    id: 19, verified: true, availability: "InStock", name: "Rumi Velvet Tuxedo", price: 139999, discountPercent: 13,
    category: "Men", collection: "The Royal Edit", image: "images/men-4.webp", shareImage: "images/share/rr-19.jpg",
    colours: ["Burgundy","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "A dark shawl lapel sets off the richness of wine velvet.", newArrival: false, featured: false
  },
  {
    id: 20, verified: true, availability: "InStock", name: "Gul Floral Anarkali", price: 145999, discountPercent: 15,
    category: "Women", collection: "The Royal Edit", image: "images/women-4.webp", shareImage: "images/share/rr-20.jpg",
    colours: ["Pink","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "Trailing flowers run from the embroidered bodice to a generous flared hem.", newArrival: false, featured: true
  },
  {
    id: 21, verified: true, availability: "InStock", name: "Aaina Evening Bag", price: 149999, discountPercent: 5,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-4.webp", shareImage: "images/share/rr-21.jpg",
    colours: ["Gold"], sizes: ["One size"],
    stock: [[1]],
    description: "An ornate round evening case with a crystal top closure and chain strap.", newArrival: false, featured: true
  },
  {
    id: 22, verified: true, availability: "InStock", name: "Naira Evening Sandals", price: 69999, discountPercent: 5,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-4.webp", shareImage: "images/share/rr-22.jpg",
    colours: ["Gold"], sizes: ["3","4","5","6","7","8"],
    stock: [[4,2,5,3,1,4]],
    description: "Fine ankle straps and slender high heels with a metallic finish.", newArrival: false, featured: false
  },
  {
    id: 23, verified: true, availability: "InStock", name: "Pari Festive Gown", price: 53999, discountPercent: 26,
    category: "Kids", collection: "Little Royals", image: "images/kids-4.webp", shareImage: "images/share/rr-23.jpg",
    colours: ["Green","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[2,5,3,1],[4,2,5,3],[1,4,2,5],[3,1,4,2]],
    description: "Floral details decorate a long green gown with a flared skirt.", newArrival: false, featured: false
  },
  {
    id: 24, verified: true, availability: "InStock", name: "Sahil Evening Sherwani", price: 279999, discountPercent: 20,
    category: "Men", collection: "After Dark", image: "images/evening-4.webp", shareImage: "images/share/rr-24.jpg",
    colours: ["Emerald","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "A long embroidered coat with a matching drape in deep green.", newArrival: false, featured: false
  },
  {
    id: 25, verified: true, availability: "InStock", name: "Kesar Embroidered Kurta", price: 49999, discountPercent: 9,
    category: "Men", collection: "The Royal Edit", image: "images/men-5.webp", shareImage: "images/share/rr-25.jpg",
    colours: ["Ivory","Blush","Black","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "Delicate embroidery follows the placket and sleeves of this relaxed kurta.", newArrival: false, featured: false
  },
  {
    id: 26, verified: true, availability: "InStock", name: "Ira Velvet Saree", price: 219999, discountPercent: 13,
    category: "Women", collection: "The Wedding Edit", image: "images/women-5.webp", shareImage: "images/share/rr-26.jpg",
    colours: ["Plum","Black","Ivory","Navy"], sizes: ["One size"],
    stock: [[1],[3],[5],[2]],
    description: "Deep plum velvet meets a delicate gold border and a matching blouse.", newArrival: false, featured: false
  },
  {
    id: 27, verified: true, availability: "InStock", name: "Zari Potli", price: 52999, discountPercent: 18,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-5.webp", shareImage: "images/share/rr-27.jpg",
    colours: ["Emerald"], sizes: ["One size"],
    stock: [[4]],
    description: "A gathered evening bag with a beaded handle and tasseled drawstrings.", newArrival: false, featured: false
  },
  {
    id: 28, verified: true, availability: "InStock", name: "Regent Leather Oxfords", price: 66999, discountPercent: 17,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-5.webp", shareImage: "images/share/rr-28.jpg",
    colours: ["Black"], sizes: ["6","7","8","9","10","11"],
    stock: [[2,5,3,1,4,2]],
    description: "A classic lace-up profile with a polished toe cap.", newArrival: false, featured: false
  },
  {
    id: 29, verified: true, availability: "InStock", name: "Ravi Kurta Set", price: 34999, discountPercent: 9,
    category: "Kids", collection: "Little Royals", image: "images/kids-5.webp", shareImage: "images/share/rr-29.jpg",
    colours: ["Gold","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[5,3,1,4],[2,5,3,1],[4,2,5,3],[1,4,2,5]],
    description: "A golden kurta with a short placket, paired with pale trousers.", newArrival: false, featured: false
  },
  {
    id: 30, verified: true, availability: "InStock", name: "Roshni Sequin Saree", price: 249999, discountPercent: 7,
    category: "Women", collection: "After Dark", image: "images/evening-5.webp", shareImage: "images/share/rr-30.jpg",
    colours: ["Red","Black","Ivory","Navy"], sizes: ["One size"],
    stock: [[3],[5],[2],[4]],
    description: "A ruby drape that catches the light with every step.", newArrival: false, featured: false
  },
  {
    id: 31, verified: true, availability: "InStock", name: "Gulab Floral Sherwani", price: 249999, discountPercent: 18,
    category: "Men", collection: "The Wedding Edit", image: "images/men-6.webp", shareImage: "images/share/rr-31.jpg",
    colours: ["Pink","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Fine floral detailing covers a rose ground, finished with a high collar.", newArrival: false, featured: false
  },
  {
    id: 32, verified: true, availability: "InStock", name: "Saba Kurta Set", price: 89999, discountPercent: 19,
    category: "Women", collection: "The Royal Edit", image: "images/women-6.webp", shareImage: "images/share/rr-32.jpg",
    colours: ["Blue","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "Powder blue trousers and a flowing dupatta complement a long embroidered kurta.", newArrival: false, featured: false
  },
  {
    id: 33, verified: true, availability: "InStock", name: "Sultan Leather Briefcase", price: 119999, discountPercent: 8,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-6.webp", shareImage: "images/share/rr-33.jpg",
    colours: ["Brown"], sizes: ["One size"],
    stock: [[2]],
    description: "A structured work bag with twin straps, a top handle and brass-toned hardware.", newArrival: false, featured: false
  },
  {
    id: 34, verified: true, availability: "InStock", name: "Genda Bridal Juttis", price: 49999, discountPercent: 25,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-6.webp", shareImage: "images/share/rr-34.jpg",
    colours: ["Red"], sizes: ["3","4","5","6","7","8"],
    stock: [[5,3,1,4,2,5]],
    description: "Fine gold embroidery covers a deep red base with a softly pointed toe.", newArrival: false, featured: false
  },
  {
    id: 35, verified: true, availability: "InStock", name: "Leela Lehenga", price: 59999, discountPercent: 20,
    category: "Kids", collection: "Little Royals", image: "images/kids-6.webp", shareImage: "images/share/rr-35.jpg",
    colours: ["Lilac","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[3,1,4,2],[5,3,1,4],[2,5,3,1],[4,2,5,3]],
    description: "A lilac skirt with small flowers, a matching top and a light dupatta.", newArrival: false, featured: false
  },
  {
    id: 36, verified: true, availability: "InStock", name: "Rohan Evening Kurta", price: 84999, discountPercent: 14,
    category: "Men", collection: "After Dark", image: "images/evening-6.webp", shareImage: "images/share/rr-36.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "All-over tonal embroidery and a band collar on a dark evening kurta.", newArrival: false, featured: true
  },
  {
    id: 37, verified: true, availability: "InStock", name: "Arman Dinner Suit", price: 169999, discountPercent: 30,
    category: "Men", collection: "The Royal Edit", image: "images/men-7.webp", shareImage: "images/share/rr-37.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A satin lapel and single button draw a clean line across a crisp white shirt.", newArrival: false, featured: false
  },
  {
    id: 38, verified: true, availability: "InStock", name: "Maharani Bridal Lehenga", price: 1499999, discountPercent: 10,
    category: "Women", collection: "The Wedding Edit", image: "images/women-7.webp", shareImage: "images/share/rr-38.jpg",
    colours: ["Red","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "An elaborate bridal set with layered botanical borders, a full skirt and a red veil.", newArrival: false, featured: false
  },
  {
    id: 39, verified: true, availability: "InStock", name: "Panna Pendant", price: 389999, discountPercent: 16,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-7.webp", shareImage: "images/share/rr-39.jpg",
    colours: ["Emerald"], sizes: ["One size"],
    stock: [[5]],
    description: "A vivid green centrepiece framed by a halo of pale stones.", newArrival: false, featured: false
  },
  {
    id: 40, verified: true, availability: "InStock", name: "Marina Suede Moccasins", price: 48999, discountPercent: 8,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-7.webp", shareImage: "images/share/rr-40.jpg",
    colours: ["Navy"], sizes: ["6","7","8","9","10","11"],
    stock: [[3,1,4,2,5,3]],
    description: "Deep blue slip-ons finished with visible pale stitching.", newArrival: false, featured: false
  },
  {
    id: 41, verified: true, availability: "InStock", name: "Raj Junior Tuxedo", price: 51999, discountPercent: 30,
    category: "Kids", collection: "Little Royals", image: "images/kids-7.webp", shareImage: "images/share/rr-41.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[1,4,2,5],[3,1,4,2],[5,3,1,4],[2,5,3,1]],
    description: "A miniature dinner suit with satin lapels and a bow tie.", newArrival: false, featured: false
  },
  {
    id: 42, verified: true, availability: "InStock", name: "Taara Beaded Gown", price: 469999, discountPercent: 12,
    category: "Women", collection: "After Dark", image: "images/evening-7.webp", shareImage: "images/share/rr-42.jpg",
    colours: ["Silver","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "Silver beading fans out from the waist of this fitted gown.", newArrival: false, featured: false
  },
  {
    id: 43, verified: true, availability: "InStock", name: "Rahat Embroidered Kurta", price: 79999, discountPercent: 8,
    category: "Men", collection: "The Royal Edit", image: "images/men-8.webp", shareImage: "images/share/rr-43.jpg",
    colours: ["Brown","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "A scattered gold motif along the collar and shoulders complements deep cocoa tones.", newArrival: false, featured: false
  },
  {
    id: 44, verified: true, availability: "InStock", name: "Raat Draped Gown", price: 219999, discountPercent: 6,
    category: "Women", collection: "The Royal Edit", image: "images/women-8.webp", shareImage: "images/share/rr-44.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "Soft folds cascade from a sculpted bodice into a floor-length evening skirt.", newArrival: false, featured: false
  },
  {
    id: 45, verified: true, availability: "InStock", name: "Baagh Silk Scarf", price: 45999, discountPercent: 18,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-8.webp", shareImage: "images/share/rr-45.jpg",
    colours: ["Black"], sizes: ["One size"],
    stock: [[3]],
    description: "Gold botanical motifs and a detailed border on a dark silk ground.", newArrival: false, featured: false
  },
  {
    id: 46, verified: true, availability: "InStock", name: "Ana Embellished Pumps", price: 79999, discountPercent: 16,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-8.webp", shareImage: "images/share/rr-46.jpg",
    colours: ["Ivory"], sizes: ["3","4","5","6","7","8"],
    stock: [[1,4,2,5,3,1]],
    description: "A pointed evening heel with pale embroidered embellishments.", newArrival: false, featured: false
  },
  {
    id: 47, verified: true, availability: "InStock", name: "Asha Festive Dress", price: 68999, discountPercent: 22,
    category: "Kids", collection: "Little Royals", image: "images/kids-8.webp", shareImage: "images/share/rr-47.jpg",
    colours: ["Ivory","Blush","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[4,2,5,3],[1,4,2,5],[3,1,4,2],[5,3,1,4]],
    description: "A layered festive dress with a soft gold border and delicate sleeves.", newArrival: false, featured: false
  },
  {
    id: 48, verified: true, availability: "InStock", name: "Neil Tuxedo", price: 169999, discountPercent: 5,
    category: "Men", collection: "After Dark", image: "images/evening-8.webp", shareImage: "images/share/rr-48.jpg",
    colours: ["Navy","Ivory","Black","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "A midnight blue dinner jacket with a lustrous shawl collar.", newArrival: false, featured: false
  },
  {
    id: 49, verified: true, availability: "InStock", name: "Sheesh Brocade Sherwani", price: 349999, discountPercent: 15,
    category: "Men", collection: "The Wedding Edit", image: "images/men-9.webp", shareImage: "images/share/rr-49.jpg",
    colours: ["Gold","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "An all-over brocade motif gives this wedding coat a sculpted profile.", newArrival: false, featured: false
  },
  {
    id: 50, verified: true, availability: "InStock", name: "Meera Banarasi Saree", price: 169999, discountPercent: 23,
    category: "Women", collection: "The Wedding Edit", image: "images/women-9.webp", shareImage: "images/share/rr-50.jpg",
    colours: ["Green","Black","Ivory","Navy"], sizes: ["One size"],
    stock: [[3],[5],[2],[4]],
    description: "Gold motifs run through a deep green drape with a broad woven border.", newArrival: false, featured: false
  },
  {
    id: 51, verified: true, availability: "InStock", name: "Ruby Garden Bangles", price: 299999, discountPercent: 19,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-9.webp", shareImage: "images/share/rr-51.jpg",
    colours: ["Red"], sizes: ["One size"],
    stock: [[1]],
    description: "A matched pair with floral edges and rows of deep red stones.", newArrival: false, featured: false
  },
  {
    id: 52, verified: true, availability: "InStock", name: "Dune Leather Sandals", price: 31999, discountPercent: 9,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-9.webp", shareImage: "images/share/rr-52.jpg",
    colours: ["Tan"], sizes: ["6","7","8","9","10","11"],
    stock: [[4,2,5,3,1,4]],
    description: "Decorative cutwork runs along broad tan straps.", newArrival: false, featured: false
  },
  {
    id: 53, verified: true, availability: "InStock", name: "Dev Waistcoat Set", price: 39999, discountPercent: 12,
    category: "Kids", collection: "Little Royals", image: "images/kids-9.webp", shareImage: "images/share/rr-53.jpg",
    colours: ["Blue","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[2,5,3,1],[4,2,5,3],[1,4,2,5],[3,1,4,2]],
    description: "A powder blue waistcoat over a white kurta and matching trousers.", newArrival: false, featured: false
  },
  {
    id: 54, verified: true, availability: "InStock", name: "Mehr Lace Kaftan", price: 114999, discountPercent: 12,
    category: "Women", collection: "After Dark", image: "images/evening-9.webp", shareImage: "images/share/rr-54.jpg",
    colours: ["Ivory","Blush","Black","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "Fluid sleeves and delicate floral lace on a soft ivory ground.", newArrival: false, featured: false
  },
  {
    id: 55, verified: true, availability: "InStock", name: "Veer Evening Shirt", price: 39999, discountPercent: 6,
    category: "Men", collection: "The Royal Edit", image: "images/men-10.webp", shareImage: "images/share/rr-55.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "Tonal embroidery sweeps across an open collar and relaxed sleeves.", newArrival: false, featured: false
  },
  {
    id: 56, verified: true, availability: "InStock", name: "Tara Pearl Lehenga", price: 549999, discountPercent: 20,
    category: "Women", collection: "The Wedding Edit", image: "images/women-10.webp", shareImage: "images/share/rr-56.jpg",
    colours: ["Ivory","Blush","Black","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Pearl-toned embroidery forms a lattice of flowers across a full skirt.", newArrival: false, featured: false
  },
  {
    id: 57, verified: true, availability: "InStock", name: "Moti Frame Clutch", price: 76999, discountPercent: 11,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-10.webp", shareImage: "images/share/rr-57.jpg",
    colours: ["Ivory"], sizes: ["One size"],
    stock: [[4]],
    description: "A small ivory evening clutch with gold sprigs and a top clasp.", newArrival: false, featured: false
  },
  {
    id: 58, verified: true, availability: "InStock", name: "Bagh Garden Juttis", price: 41999, discountPercent: 23,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-10.webp", shareImage: "images/share/rr-58.jpg",
    colours: ["Emerald"], sizes: ["3","4","5","6","7","8"],
    stock: [[2,5,3,1,4,2]],
    description: "Gold floral vines cover a deep green flat.", newArrival: false, featured: false
  },
  {
    id: 59, verified: true, availability: "InStock", name: "Kiran Lehenga", price: 55999, discountPercent: 7,
    category: "Kids", collection: "Little Royals", image: "images/kids-10.webp", shareImage: "images/share/rr-59.jpg",
    colours: ["Yellow","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[5,3,1,4],[2,5,3,1],[4,2,5,3],[1,4,2,5]],
    description: "Silver-toned flowers pick up the light on a bright yellow skirt.", newArrival: false, featured: false
  },
  {
    id: 60, verified: true, availability: "InStock", name: "Aakash Silk Kurta", price: 62999, discountPercent: 13,
    category: "Men", collection: "After Dark", image: "images/evening-10.webp", shareImage: "images/share/rr-60.jpg",
    colours: ["Blue","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "A pale blue kurta with a broad embroidered placket and collar.", newArrival: false, featured: false
  },
  {
    id: 61, verified: true, availability: "InStock", name: "Ayaan Kurta", price: 46999, discountPercent: 17,
    category: "Men", collection: "The Royal Edit", image: "images/men-11.webp", shareImage: "images/share/rr-61.jpg",
    colours: ["Sage","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Fine threadwork and a soft green weave for a daytime celebration.", newArrival: false, featured: false
  },
  {
    id: 62, verified: true, availability: "InStock", name: "Sona Cocktail Dress", price: 149999, discountPercent: 28,
    category: "Women", collection: "The Royal Edit", image: "images/women-11.webp", shareImage: "images/share/rr-62.jpg",
    colours: ["Gold","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A shimmering fitted dress with trailing detail and a softly curved hem.", newArrival: false, featured: false
  },
  {
    id: 63, verified: true, availability: "InStock", name: "Imperial Buckle Belt", price: 51999, discountPercent: 16,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-11.webp", shareImage: "images/share/rr-63.jpg",
    colours: ["Black"], sizes: ["30","32","34","36","38"],
    stock: [[2,5,3,1,4]],
    description: "A textured black strap with a carved gold-tone buckle.", newArrival: false, featured: false
  },
  {
    id: 64, verified: true, availability: "InStock", name: "Windsor Leather Brogues", price: 72999, discountPercent: 11,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-11.webp", shareImage: "images/share/rr-64.jpg",
    colours: ["Burgundy"], sizes: ["6","7","8","9","10","11"],
    stock: [[5,3,1,4,2,5]],
    description: "Perforated wingtip details trace the toe of a polished lace-up.", newArrival: false, featured: false
  },
  {
    id: 65, verified: true, availability: "InStock", name: "Shaan Sherwani", price: 62999, discountPercent: 19,
    category: "Kids", collection: "Little Royals", image: "images/kids-11.webp", shareImage: "images/share/rr-65.jpg",
    colours: ["Burgundy","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[3,1,4,2],[5,3,1,4],[2,5,3,1],[4,2,5,3]],
    description: "A festive coat with a neat button front and pale trousers.", newArrival: false, featured: false
  },
  {
    id: 66, verified: true, availability: "InStock", name: "Nargis Anarkali", price: 229999, discountPercent: 26,
    category: "Women", collection: "After Dark", image: "images/evening-11.webp", shareImage: "images/share/rr-66.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Bold gold botanical embroidery frames the waist and sleeve of a long dress.", newArrival: false, featured: false
  },
  {
    id: 67, verified: true, availability: "InStock", name: "Samar Double-Breasted Jacket", price: 149999, discountPercent: 5,
    category: "Men", collection: "The Royal Edit", image: "images/men-12.webp", shareImage: "images/share/rr-67.jpg",
    colours: ["Ivory","Blush","Black","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A wide lapel and warm metallic buttons frame a soft, double-breasted jacket.", newArrival: false, featured: false
  },
  {
    id: 68, verified: true, availability: "InStock", name: "Rooh Silk Saree", price: 179999, discountPercent: 20,
    category: "Women", collection: "The Wedding Edit", image: "images/women-12.webp", shareImage: "images/share/rr-68.jpg",
    colours: ["Pink","Black","Ivory","Navy"], sizes: ["One size"],
    stock: [[2],[4],[1],[3]],
    description: "A rose silk drape with a wide border that reflects a warm golden sheen.", newArrival: false, featured: false
  },
  {
    id: 69, verified: true, availability: "InStock", name: "Amber Sunglasses", price: 43999, discountPercent: 24,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-12.webp", shareImage: "images/share/rr-69.jpg",
    colours: ["Brown"], sizes: ["One size"],
    stock: [[5]],
    description: "A warm tortoiseshell frame paired with dark rounded lenses.", newArrival: false, featured: false
  },
  {
    id: 70, verified: true, availability: "InStock", name: "Noir Slingbacks", price: 76999, discountPercent: 10,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-12.webp", shareImage: "images/share/rr-70.jpg",
    colours: ["Black"], sizes: ["3","4","5","6","7","8"],
    stock: [[3,1,4,2,5,3]],
    description: "A gold embellishment at the toe and a slim strap at the heel.", newArrival: false, featured: false
  },
  {
    id: 71, verified: true, availability: "InStock", name: "Nisha Party Dress", price: 44999, discountPercent: 18,
    category: "Kids", collection: "Little Royals", image: "images/kids-12.webp", shareImage: "images/share/rr-71.jpg",
    colours: ["Navy","Ivory","Black","Burgundy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[1,4,2,5],[3,1,4,2],[5,3,1,4],[2,5,3,1]],
    description: "A sheer overlay with gold sprigs and a broad embroidered border.", newArrival: false, featured: false
  },
  {
    id: 72, verified: true, availability: "InStock", name: "Rang Waistcoat Set", price: 95999, discountPercent: 13,
    category: "Men", collection: "After Dark", image: "images/evening-12.webp", shareImage: "images/share/rr-72.jpg",
    colours: ["Red","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A vivid brocade waistcoat with a pale long-sleeved kurta.", newArrival: false, featured: false
  },
  {
    id: 73, verified: true, availability: "InStock", name: "Agni Kurta", price: 44999, discountPercent: 14,
    category: "Men", collection: "The Royal Edit", image: "images/men-13.webp", shareImage: "images/share/rr-73.jpg",
    colours: ["Rust","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "A narrow embroidered placket brings a little shine to a warm terracotta weave.", newArrival: false, featured: false
  },
  {
    id: 74, verified: true, availability: "InStock", name: "Saira Gold Border Saree", price: 259999, discountPercent: 6,
    category: "Women", collection: "The Wedding Edit", image: "images/women-13.webp", shareImage: "images/share/rr-74.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["One size"],
    stock: [[5],[2],[4],[1]],
    description: "A black drape with gold sprigs and an ornate, scalloped border.", newArrival: false, featured: false
  },
  {
    id: 75, verified: true, availability: "InStock", name: "Sandstone Leather Tote", price: 98999, discountPercent: 11,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-13.webp", shareImage: "images/share/rr-75.jpg",
    colours: ["Tan"], sizes: ["One size"],
    stock: [[3]],
    description: "Tall handles and clean seams give this everyday tote its shape.", newArrival: false, featured: false
  },
  {
    id: 76, verified: true, availability: "InStock", name: "Darbar Wedding Mojaris", price: 51999, discountPercent: 6,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-13.webp", shareImage: "images/share/rr-76.jpg",
    colours: ["Ivory"], sizes: ["6","7","8","9","10","11"],
    stock: [[1,4,2,5,3,1]],
    description: "Warm ivory brocade and curled toes for a wedding sherwani.", newArrival: false, featured: false
  },
  {
    id: 77, verified: true, availability: "InStock", name: "Basant Kurta", price: 29999, discountPercent: 25,
    category: "Kids", collection: "Little Royals", image: "images/kids-13.webp", shareImage: "images/share/rr-77.jpg",
    colours: ["Sage","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[4,2,5,3],[1,4,2,5],[3,1,4,2],[5,3,1,4]],
    description: "A pale green kurta with a stitched placket and ivory trousers.", newArrival: false, featured: false
  },
  {
    id: 78, verified: true, availability: "InStock", name: "Indigo Sequin Saree", price: 239999, discountPercent: 17,
    category: "Women", collection: "After Dark", image: "images/evening-13.webp", shareImage: "images/share/rr-78.jpg",
    colours: ["Navy","Ivory","Black","Burgundy"], sizes: ["One size"],
    stock: [[2],[4],[1],[3]],
    description: "Midnight blue sequins and a narrow silver border follow a sweeping drape.", newArrival: false, featured: false
  },
  {
    id: 79, verified: true, availability: "InStock", name: "Kabir Nehru Set", price: 72999, discountPercent: 11,
    category: "Men", collection: "The Royal Edit", image: "images/men-14.webp", shareImage: "images/share/rr-79.jpg",
    colours: ["Navy","Ivory","Black","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "An ink blue waistcoat with a folded pocket square sits over an ivory kurta.", newArrival: false, featured: false
  },
  {
    id: 80, verified: true, availability: "InStock", name: "Sitara Kurta Set", price: 84999, discountPercent: 14,
    category: "Women", collection: "The Royal Edit", image: "images/women-14.webp", shareImage: "images/share/rr-80.jpg",
    colours: ["Rust","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "A straight kurta and softly tapered trousers edged with metallic thread.", newArrival: false, featured: false
  },
  {
    id: 81, verified: true, availability: "InStock", name: "Darbar Cufflinks", price: 54999, discountPercent: 21,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-14.webp", shareImage: "images/share/rr-81.jpg",
    colours: ["Gold"], sizes: ["One size"],
    stock: [[1]],
    description: "A pair of round cufflinks with an ornate floral face.", newArrival: false, featured: false
  },
  {
    id: 82, verified: true, availability: "InStock", name: "Pankh Beaded Sandals", price: 35999, discountPercent: 17,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-14.webp", shareImage: "images/share/rr-82.jpg",
    colours: ["Peach"], sizes: ["3","4","5","6","7","8"],
    stock: [[4,2,5,3,1,4]],
    description: "Decorated straps fan across a flat open sandal.", newArrival: false, featured: false
  },
  {
    id: 83, verified: true, availability: "InStock", name: "Rani Festive Dress", price: 58999, discountPercent: 10,
    category: "Kids", collection: "Little Royals", image: "images/kids-14.webp", shareImage: "images/share/rr-83.jpg",
    colours: ["Red","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[2,5,3,1],[4,2,5,3],[1,4,2,5],[3,1,4,2]],
    description: "A bright red dress with gold flowers and a flared hem.", newArrival: false, featured: false
  },
  {
    id: 84, verified: true, availability: "InStock", name: "Shahi Goldwork Sherwani", price: 389999, discountPercent: 26,
    category: "Men", collection: "After Dark", image: "images/evening-14.webp", shareImage: "images/share/rr-84.jpg",
    colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "An all-over pattern of gold vines and blossoms on a black wedding coat.", newArrival: false, featured: false
  },
  {
    id: 85, verified: true, availability: "InStock", name: "Mehr Woven Bandhgala", price: 159999, discountPercent: 17,
    category: "Men", collection: "The Royal Edit", image: "images/men-15.webp", shareImage: "images/share/rr-85.jpg",
    colours: ["Charcoal","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "A tone-on-tone floral pattern runs across a close-fitting jacket.", newArrival: false, featured: false
  },
  {
    id: 86, verified: true, availability: "InStock", name: "Falak Floral Lehenga", price: 385999, discountPercent: 25,
    category: "Women", collection: "The Wedding Edit", image: "images/women-15.webp", shareImage: "images/share/rr-86.jpg",
    colours: ["Lilac","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "A sheer dupatta and pale metallic florals soften a lilac skirt.", newArrival: false, featured: false
  },
  {
    id: 87, verified: true, availability: "InStock", name: "Amara Saddle Bag", price: 115999, discountPercent: 30,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-15.webp", shareImage: "images/share/rr-87.jpg",
    colours: ["Red"], sizes: ["One size"],
    stock: [[4]],
    description: "Rounded red leather with a slim top handle and gold closure.", newArrival: false, featured: false
  },
  {
    id: 88, verified: true, availability: "InStock", name: "Aravali Chelsea Boots", price: 88999, discountPercent: 11,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-15.webp", shareImage: "images/share/rr-88.jpg",
    colours: ["Brown"], sizes: ["6","7","8","9","10","11"],
    stock: [[2,5,3,1,4,2]],
    description: "Soft brown suede and elastic side panels rise just above the ankle.", newArrival: false, featured: false
  },
  {
    id: 89, verified: true, availability: "InStock", name: "Aman Waistcoat Set", price: 42999, discountPercent: 10,
    category: "Kids", collection: "Little Royals", image: "images/kids-15.webp", shareImage: "images/share/rr-89.jpg",
    colours: ["Peach","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[5,3,1,4],[2,5,3,1],[4,2,5,3],[1,4,2,5]],
    description: "A floral waistcoat and a soft cream kurta for daytime occasions.", newArrival: false, featured: false
  },
  {
    id: 90, verified: true, availability: "InStock", name: "Aarohi Palazzo Set", price: 149999, discountPercent: 15,
    category: "Women", collection: "After Dark", image: "images/evening-15.webp", shareImage: "images/share/rr-90.jpg",
    colours: ["Peach","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "Peach embroidery and a sheer wrap paired with wide trousers.", newArrival: false, featured: false
  },
  {
    id: 91, verified: true, availability: "InStock", name: "Suraj Brocade Kurta", price: 65999, discountPercent: 16,
    category: "Men", collection: "The Royal Edit", image: "images/men-16.webp", shareImage: "images/share/rr-91.jpg",
    colours: ["Ochre","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Golden thread draws a pattern of small flowers against a turmeric ground.", newArrival: false, featured: false
  },
  {
    id: 92, verified: true, availability: "InStock", name: "Anaya Satin Gown", price: 189999, discountPercent: 19,
    category: "Women", collection: "The Royal Edit", image: "images/women-16.webp", shareImage: "images/share/rr-92.jpg",
    colours: ["Red","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A gathered waist and softly curved neckline shape a fluid satin gown.", newArrival: false, featured: false
  },
  {
    id: 93, verified: true, availability: "InStock", name: "Maharani Choker", price: 1299999, discountPercent: 28,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-16.webp", shareImage: "images/share/rr-93.jpg",
    colours: ["Emerald"], sizes: ["One size"],
    stock: [[2]],
    description: "A wide bridal collar set with green centre stones and hanging drops.", newArrival: false, featured: false
  },
  {
    id: 94, verified: true, availability: "InStock", name: "Sitara Crystal Heels", price: 95999, discountPercent: 14,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-16.webp", shareImage: "images/share/rr-94.jpg",
    colours: ["Silver"], sizes: ["3","4","5","6","7","8"],
    stock: [[5,3,1,4,2,5]],
    description: "A crystal finish and slim heel frame a pointed toe.", newArrival: false, featured: false
  },
  {
    id: 95, verified: true, availability: "InStock", name: "Dia Celebration Gown", price: 63999, discountPercent: 16,
    category: "Kids", collection: "Little Royals", image: "images/kids-16.webp", shareImage: "images/share/rr-95.jpg",
    colours: ["Blue","Ivory","Black","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[3,1,4,2],[5,3,1,4],[2,5,3,1],[4,2,5,3]],
    description: "A long pale blue dress with a full skirt and fine gold detail.", newArrival: false, featured: false
  },
  {
    id: 96, verified: true, availability: "InStock", name: "Zain Wool Blazer", price: 135999, discountPercent: 24,
    category: "Men", collection: "After Dark", image: "images/evening-16.webp", shareImage: "images/share/rr-96.jpg",
    colours: ["Brown","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Dark buttons and broad lapels bring structure to a warm brown jacket.", newArrival: false, featured: false
  },
  {
    id: 97, verified: true, availability: "InStock", name: "Aarav Palace Sherwani", price: 289999, discountPercent: 13,
    category: "Men", collection: "The Wedding Edit", image: "images/category-1.webp", shareImage: "images/share/rr-97.jpg",
    colours: ["Ivory","Black","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "Light catches the textured thread of a high-collared ivory wedding coat.", newArrival: false, featured: false
  },
  {
    id: 98, verified: true, availability: "InStock", name: "Jodhpur Bridal Lehenga", price: 899999, discountPercent: 6,
    category: "Women", collection: "The Wedding Edit", image: "images/category-2.webp", shareImage: "images/share/rr-98.jpg",
    colours: ["Burgundy","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "Deep wine velvet with an ornate border, paired with a matching veil.", newArrival: false, featured: false
  },
  {
    id: 99, verified: true, availability: "InStock", name: "Utsav Sibling Set", price: 117999, discountPercent: 22,
    category: "Kids", collection: "Little Royals", image: "images/category-3.webp", shareImage: "images/share/rr-99.jpg",
    colours: ["Ivory","Black","Navy","Burgundy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[5,3,1,4],[2,5,3,1],[4,2,5,3],[1,4,2,5]],
    description: "A coordinated pair of festive looks in blush and ivory. Confirm both sizes with our stylist.", newArrival: false, featured: false
  },
  {
    id: 100, verified: true, availability: "InStock", name: "Raja Tassel Loafers", price: 74999, discountPercent: 8,
    category: "Footwear", collection: "Finishing Touches", image: "images/category-4.webp", shareImage: "images/share/rr-100.jpg",
    colours: ["Brown"], sizes: ["3","4","5","6","7","8"],
    stock: [[3,1,4,2,5,3]],
    description: "A hand-finished look with double leather tassels and a low stacked heel.", newArrival: false, featured: false
  },
  {
    id: 101, verified: true, availability: "InStock", name: "Rani Quilted Bag", price: 159999, discountPercent: 29,
    category: "Accessories", collection: "Finishing Touches", image: "images/category-5.webp", shareImage: "images/share/rr-101.jpg",
    colours: ["Black"], sizes: ["One size"],
    stock: [[1]],
    description: "A quilted top-handle bag with a broad gold clasp and curved flap.", newArrival: false, featured: false
  },
  {
    id: 102, verified: true, availability: "InStock", name: "Bel Embroidered Stole", price: 98999, discountPercent: 20,
    category: "Accessories", collection: "Finishing Touches", image: "images/category-6.webp", shareImage: "images/share/rr-102.jpg",
    colours: ["Black"], sizes: ["One size"],
    stock: [[4]],
    description: "Gold vines and embroidered blossoms wind along a black silk border.", newArrival: false, featured: false
  },
  {
    id: 103, verified: true, availability: "InStock", name: "Ivory Cable-Knit Sweater", price: 29999, discountPercent: 11,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w01.webp", shareImage: "images/share/rr-103.jpg",
    styleCode: "RR-W01", tags: "sweaters jumper pullover knitwear", colours: ["Ivory","Black","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "A cream crew neck with braided knit panels and ribbed cuffs.", newArrival: true, featured: false
  },
  {
    id: 104, verified: true, availability: "InStock", name: "Camel Belted Coat", price: 69999, discountPercent: 21,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w02.webp", shareImage: "images/share/rr-104.jpg",
    styleCode: "RR-W02", tags: "coats long coat wrap", colours: ["Camel","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "A camel coat with a tie belt, deep lapels and side pockets.", newArrival: true, featured: false
  },
  {
    id: 105, verified: true, availability: "InStock", name: "Burgundy Puffer Jacket", price: 49999, discountPercent: 12,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w03.webp", shareImage: "images/share/rr-105.jpg",
    styleCode: "RR-W03", tags: "jackets puffer", colours: ["Burgundy","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "A wine red quilted jacket with a high collar and a centre zip.", newArrival: true, featured: false
  },
  {
    id: 106, verified: true, availability: "InStock", name: "Forest Ribbed Sweater", price: 29999, discountPercent: 15,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w04.webp", shareImage: "images/share/rr-106.jpg",
    styleCode: "RR-W04", tags: "sweaters jumper pullover knitwear", colours: ["Forest Green","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "A forest green turtleneck with vertical ribbing and a folded collar.", newArrival: true, featured: false
  },
  {
    id: 107, verified: true, availability: "InStock", name: "Charcoal Overcoat", price: 69999, discountPercent: 27,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w05.webp", shareImage: "images/share/rr-107.jpg",
    styleCode: "RR-W05", tags: "coats overcoats long coat", colours: ["Charcoal","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A long double-breasted coat with wide lapels and dark buttons.", newArrival: true, featured: false
  },
  {
    id: 108, verified: true, availability: "InStock", name: "Cognac Flight Jacket", price: 49999, discountPercent: 17,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w06.webp", shareImage: "images/share/rr-108.jpg",
    styleCode: "RR-W06", tags: "jackets bomber aviator", colours: ["Cognac","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "A brown flight jacket with a contrasting cream collar and zip front.", newArrival: true, featured: false
  },
  {
    id: 109, verified: true, availability: "InStock", name: "Rust Cable-Knit Sweater", price: 29999, discountPercent: 8,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w07.webp", shareImage: "images/share/rr-109.jpg",
    styleCode: "RR-W07", tags: "sweaters jumper pullover knitwear boys", colours: ["Rust","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[5,3,1,4],[2,5,3,1],[4,2,5,3],[1,4,2,5]],
    description: "A rust orange crew neck with braided panels and a ribbed hem.", newArrival: true, featured: false
  },
  {
    id: 110, verified: true, availability: "InStock", name: "Ruby Button Coat", price: 69999, discountPercent: 18,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w08.webp", shareImage: "images/share/rr-110.jpg",
    styleCode: "RR-W08", tags: "coats girls double-breasted", colours: ["Red","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[3,1,4,2],[5,3,1,4],[2,5,3,1],[4,2,5,3]],
    description: "A red flared coat with a rounded collar and two rows of black buttons.", newArrival: true, featured: false
  },
  {
    id: 111, verified: true, availability: "InStock", name: "Navy Hooded Jacket", price: 49999, discountPercent: 23,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w09.webp", shareImage: "images/share/rr-111.jpg",
    styleCode: "RR-W09", tags: "jackets puffer boys", colours: ["Navy","Black","Ivory","Burgundy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[1,4,2,5],[3,1,4,2],[5,3,1,4],[2,5,3,1]],
    description: "A navy puffer with a hood, a zip front and horizontal quilting.", newArrival: true, featured: false
  },
  {
    id: 112, verified: true, availability: "InStock", name: "Belted Rib Cardigan", price: 29999, discountPercent: 23,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w10.webp", shareImage: "images/share/rr-112.jpg",
    styleCode: "RR-W10", tags: "cardigans sweaters knitwear", colours: ["Burgundy","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A ribbed shawl collar, patch pockets and a tie belt frame this long cardigan.", newArrival: true, featured: false
  },
  {
    id: 113, verified: true, availability: "InStock", name: "Roll Neck Knit Dress", price: 29999, discountPercent: 9,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w11.webp", shareImage: "images/share/rr-113.jpg",
    styleCode: "RR-W11", tags: "sweater dresses knitwear", colours: ["Ivory","Black","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "Fine vertical ribs run from the folded collar to a knee-length hem.", newArrival: true, featured: false
  },
  {
    id: 114, verified: true, availability: "InStock", name: "Diamond Quilted Vest", price: 49999, discountPercent: 26,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w12.webp", shareImage: "images/share/rr-114.jpg",
    styleCode: "RR-W12", tags: "vests jackets gilet", colours: ["Olive","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "A high stand collar and diamond quilting give this sleeveless zip vest its shape.", newArrival: true, featured: false
  },
  {
    id: 115, verified: true, availability: "InStock", name: "Pouch Pocket Hoodie", price: 29999, discountPercent: 25,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w13.webp", shareImage: "images/share/rr-115.jpg",
    styleCode: "RR-W13", tags: "hoodies sweatshirts", colours: ["Espresso","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "A deep drawstring hood and a roomy front pocket finish this dark brown pullover.", newArrival: true, featured: false
  },
  {
    id: 116, verified: true, availability: "InStock", name: "Windowpane Overshirt", price: 29999, discountPercent: 29,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w14.webp", shareImage: "images/share/rr-116.jpg",
    styleCode: "RR-W14", tags: "shirts overshirts checks", colours: ["Navy","Black","Ivory","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Grey windowpane checks cross a button front and two chest pockets.", newArrival: true, featured: false
  },
  {
    id: 117, verified: true, availability: "InStock", name: "Half-Zip Sweater", price: 29999, discountPercent: 22,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w15.webp", shareImage: "images/share/rr-117.jpg",
    styleCode: "RR-W15", tags: "sweaters pullovers knitwear", colours: ["Oxblood","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A gold half zip opens the standing collar on this ribbed knit.", newArrival: true, featured: false
  },
  {
    id: 118, verified: true, availability: "InStock", name: "Lilac Crew Sweatshirt", price: 29999, discountPercent: 10,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w16.webp", shareImage: "images/share/rr-118.jpg",
    styleCode: "RR-W16", tags: "sweatshirts girls", colours: ["Lavender","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[2,5,3,1],[4,2,5,3],[1,4,2,5],[3,1,4,2]],
    description: "A rounded neckline and gathered cuffs give this sweatshirt an easy fit.", newArrival: true, featured: false
  },
  {
    id: 119, verified: true, availability: "InStock", name: "Fleece Jogger Set", price: 29999, discountPercent: 24,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w17.webp", shareImage: "images/share/rr-119.jpg",
    styleCode: "RR-W17", tags: "hoodies tracksuits boys", colours: ["Teal","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[5,3,1,4],[2,5,3,1],[4,2,5,3],[1,4,2,5]],
    description: "A deep teal hooded top pairs with matching cuffed joggers.", newArrival: true, featured: false
  },
  {
    id: 120, verified: true, availability: "InStock", name: "Padded Zip Vest", price: 49999, discountPercent: 26,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w18.webp", shareImage: "images/share/rr-120.jpg",
    styleCode: "RR-W18", tags: "vests jackets gilet girls", colours: ["Rust","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[3,1,4,2],[5,3,1,4],[2,5,3,1],[4,2,5,3]],
    description: "Horizontal quilting and a high collar frame this bright orange sleeveless layer.", newArrival: true, featured: false
  },
  {
    id: 121, verified: true, availability: "InStock", name: "Hooded Parka", price: 49999, discountPercent: 27,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w19.webp", shareImage: "images/share/rr-121.jpg",
    styleCode: "RR-W19", tags: "jackets parkas", colours: ["Pine","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "A drawstring hood, shaped waist and roomy flap pockets finish this green parka.", newArrival: true, featured: false
  },
  {
    id: 122, verified: true, availability: "InStock", name: "Midnight Bomber Jacket", price: 49999, discountPercent: 7,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w20.webp", shareImage: "images/share/rr-122.jpg",
    styleCode: "RR-W20", tags: "jackets bombers", colours: ["Black","Ivory","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A satin sheen contrasts with the ribbed collar and cuffs on this zip jacket.", newArrival: true, featured: false
  },
  {
    id: 123, verified: true, availability: "InStock", name: "Button Front Teddy Coat", price: 69999, discountPercent: 29,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w21.webp", shareImage: "images/share/rr-123.jpg",
    styleCode: "RR-W21", tags: "coats girls", colours: ["Cream","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[2,5,3,1],[4,2,5,3],[1,4,2,5],[3,1,4,2]],
    description: "Oversized lapels and dark buttons stand out against the soft, textured finish.", newArrival: true, featured: false
  },
  {
    id: 124, verified: true, availability: "InStock", name: "Riding Boots", price: 19999, discountPercent: 6,
    category: "Footwear", collection: "Winter Collection", image: "images/winter/rr-w22.webp", shareImage: "images/share/rr-124.jpg",
    styleCode: "RR-W22", tags: "women boots knee high shoes", colours: ["Chocolate"], sizes: ["3","4","5","6","7","8"],
    stock: [[5,3,1,4,2,5]],
    description: "Knee-high brown boots with a low block heel and a gold emblem near the cuff.", newArrival: true, featured: false
  },
  {
    id: 125, verified: true, availability: "InStock", name: "Lace-Up Ankle Boots", price: 19999, discountPercent: 30,
    category: "Footwear", collection: "Winter Collection", image: "images/winter/rr-w23.webp", shareImage: "images/share/rr-125.jpg",
    styleCode: "RR-W23", tags: "men boots shoes", colours: ["Black"], sizes: ["6","7","8","9","10","11"],
    stock: [[3,1,4,2,5,3]],
    description: "Contrast stitching, metal eyelets and a ridged sole finish these high lace-ups.", newArrival: true, featured: false
  },
  {
    id: 126, verified: true, availability: "InStock", name: "Quilted Backpack", price: 9999, discountPercent: 14,
    category: "Accessories", collection: "Winter Collection", image: "images/winter/rr-w24.webp", shareImage: "images/share/rr-126.jpg",
    styleCode: "RR-W24", tags: "bags backpacks", colours: ["Navy"], sizes: ["One size"],
    stock: [[1]],
    description: "A top handle and zipped front pocket sit against diamond quilting.", newArrival: true, featured: false
  },
  {
    id: 127, verified: true, availability: "InStock", name: "Fisherman Beanie", price: 9999, discountPercent: 21,
    category: "Accessories", collection: "Winter Collection", image: "images/winter/rr-w25.webp", shareImage: "images/share/rr-127.jpg",
    styleCode: "RR-W25", tags: "beanies hats caps knitwear", colours: ["Merlot"], sizes: ["One size"],
    stock: [[4]],
    description: "Chunky ribs and a deep turned cuff give this red beanie its shape.", newArrival: true, featured: false
  },
  {
    id: 128, verified: true, availability: "InStock", name: "Fringed Scarf", price: 9999, discountPercent: 24,
    category: "Accessories", collection: "Winter Collection", image: "images/winter/rr-w26.webp", shareImage: "images/share/rr-128.jpg",
    styleCode: "RR-W26", tags: "scarves wraps", colours: ["Camel"], sizes: ["One size"],
    stock: [[2]],
    description: "A long camel scarf with a brushed finish and loose fringe at each end.", newArrival: true, featured: false
  },
  {
    id: 129, verified: true, availability: "InStock", name: "Cuff Detail Gloves", price: 9999, discountPercent: 20,
    category: "Accessories", collection: "Winter Collection", image: "images/winter/rr-w27.webp", shareImage: "images/share/rr-129.jpg",
    styleCode: "RR-W27", tags: "gloves", colours: ["Espresso"], sizes: ["One size"],
    stock: [[5]],
    description: "Dark brown gloves with a smooth finish, raised seams and a gold cuff detail.", newArrival: true, featured: false
  },
  {
    id: 130, verified: true, availability: "InStock", name: "Belted Shirt Dress", price: 29999, discountPercent: 28,
    category: "Women", collection: "Summer Collection", image: "images/summer/rr-s01.webp", shareImage: "images/share/rr-130.jpg",
    styleCode: "RR-S01", tags: "dresses shirt dresses", colours: ["Sky Blue","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "A matching buckle belt shapes the short-sleeved button-front dress.", newArrival: true, featured: false
  },
  {
    id: 131, verified: true, availability: "InStock", name: "Tiered Sundress", price: 29999, discountPercent: 19,
    category: "Women", collection: "Summer Collection", image: "images/summer/rr-s02.webp", shareImage: "images/share/rr-131.jpg",
    styleCode: "RR-S02", tags: "dresses sundresses maxi", colours: ["Marigold","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2]],
    description: "Wide straps and a square neckline lead into a tiered, full-length skirt.", newArrival: true, featured: false
  },
  {
    id: 132, verified: true, availability: "InStock", name: "Border Print Kaftan", price: 29999, discountPercent: 23,
    category: "Women", collection: "Summer Collection", image: "images/summer/rr-s03.webp", shareImage: "images/share/rr-132.jpg",
    styleCode: "RR-S03", tags: "kaftans dresses resort", colours: ["Turquoise","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3],[5,3,1,4,2,5]],
    description: "A white patterned border frames the V-neck, wide sleeves and flowing hem.", newArrival: true, featured: false
  },
  {
    id: 133, verified: true, availability: "InStock", name: "Tipped Collar Polo", price: 29999, discountPercent: 22,
    category: "Men", collection: "Summer Collection", image: "images/summer/rr-s04.webp", shareImage: "images/share/rr-133.jpg",
    styleCode: "RR-S04", tags: "polo shirts polos tees", colours: ["Pine","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1],[3,1,4,2,5,3]],
    description: "Cream tipping trims the collar and sleeves of a deep green polo.", newArrival: true, featured: false
  },
  {
    id: 134, verified: true, availability: "InStock", name: "Camp Collar Shirt", price: 29999, discountPercent: 29,
    category: "Men", collection: "Summer Collection", image: "images/summer/rr-s05.webp", shareImage: "images/share/rr-134.jpg",
    styleCode: "RR-S05", tags: "shirts resort striped", colours: ["Sky Blue","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "Blue and white stripes meet an open collar and a straight, relaxed hem.", newArrival: true, featured: false
  },
  {
    id: 135, verified: true, availability: "InStock", name: "Tailored Summer Shorts", price: 29999, discountPercent: 13,
    category: "Men", collection: "Summer Collection", image: "images/summer/rr-s06.webp", shareImage: "images/share/rr-135.jpg",
    styleCode: "RR-S06", tags: "shorts bermuda", colours: ["Sand","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "Beige shorts with belt loops, side pockets and a straight cut above the knee.", newArrival: true, featured: false
  },
  {
    id: 136, verified: true, availability: "InStock", name: "Garden Sundress", price: 29999, discountPercent: 21,
    category: "Kids", collection: "Summer Collection", image: "images/summer/rr-s07.webp", shareImage: "images/share/rr-136.jpg",
    styleCode: "RR-S07", tags: "dresses sundresses floral girls", colours: ["Rose Pink","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[1,4,2,5],[3,1,4,2],[5,3,1,4],[2,5,3,1]],
    description: "Flutter sleeves and tiny pink flowers finish a tiered skirt.", newArrival: true, featured: false
  },
  {
    id: 137, verified: true, availability: "InStock", name: "Ocean Crew T-Shirt", price: 29999, discountPercent: 29,
    category: "Kids", collection: "Summer Collection", image: "images/summer/rr-s08.webp", shareImage: "images/share/rr-137.jpg",
    styleCode: "RR-S08", tags: "t-shirts tees boys", colours: ["Blue","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[4,2,5,3],[1,4,2,5],[3,1,4,2],[5,3,1,4]],
    description: "A bright blue short-sleeved tee with a classic round neck.", newArrival: true, featured: false
  },
  {
    id: 138, verified: true, availability: "InStock", name: "Resort Shorts Set", price: 29999, discountPercent: 27,
    category: "Kids", collection: "Summer Collection", image: "images/summer/rr-s09.webp", shareImage: "images/share/rr-138.jpg",
    styleCode: "RR-S09", tags: "shirts shorts sets boys", colours: ["Mint","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[2,5,3,1],[4,2,5,3],[1,4,2,5],[3,1,4,2]],
    description: "An open-collar shirt pairs with matching shorts in pale green.", newArrival: true, featured: false
  },
  {
    id: 139, verified: true, availability: "InStock", name: "Wide-Leg Trouser Set", price: 29999, discountPercent: 22,
    category: "Women", collection: "Summer Collection", image: "images/summer/rr-s10.webp", shareImage: "images/share/rr-139.jpg",
    styleCode: "RR-S10", tags: "co-ords trousers sets", colours: ["Terracotta","Black","Ivory","Navy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4],[1,4,2,5,3,1]],
    description: "An easy sleeveless top with matching wide-leg trousers in a warm clay shade.", newArrival: true, featured: false
  },
  {
    id: 140, verified: true, availability: "InStock", name: "Band Collar Kurta", price: 29999, discountPercent: 5,
    category: "Men", collection: "Summer Collection", image: "images/summer/rr-s11.webp", shareImage: "images/share/rr-140.jpg",
    styleCode: "RR-S11", tags: "kurtas shirts", colours: ["Ivory","Black","Navy","Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    stock: [[3,1,4,2,5,3],[5,3,1,4,2,5],[2,5,3,1,4,2],[4,2,5,3,1,4]],
    description: "A short button placket, long sleeves and side slits shape this ivory kurta.", newArrival: true, featured: false
  },
  {
    id: 141, verified: true, availability: "InStock", name: "Denim Dungarees", price: 29999, discountPercent: 24,
    category: "Kids", collection: "Summer Collection", image: "images/summer/rr-s12.webp", shareImage: "images/share/rr-141.jpg",
    styleCode: "RR-S12", tags: "overalls dungarees girls", colours: ["Light Blue","Black","Ivory","Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    stock: [[1,4,2,5],[3,1,4,2],[5,3,1,4],[2,5,3,1]],
    description: "A front bib pocket and adjustable straps finish these light wash dungarees.", newArrival: true, featured: false
  },
  {
    id: 142, verified: true, availability: "InStock", name: "Cross-Strap Sandals", price: 19999, discountPercent: 28,
    category: "Footwear", collection: "Summer Collection", image: "images/summer/rr-s13.webp", shareImage: "images/share/rr-142.jpg",
    styleCode: "RR-S13", tags: "women flats sandals shoes", colours: ["Tan"], sizes: ["3","4","5","6","7","8"],
    stock: [[4,2,5,3,1,4]],
    description: "Two wide crossing straps and stitched edges frame a flat slip-on sandal.", newArrival: true, featured: false
  },
  {
    id: 143, verified: true, availability: "InStock", name: "Rope Sole Espadrilles", price: 19999, discountPercent: 28,
    category: "Footwear", collection: "Summer Collection", image: "images/summer/rr-s14.webp", shareImage: "images/share/rr-143.jpg",
    styleCode: "RR-S14", tags: "men loafers shoes espadrilles", colours: ["Navy"], sizes: ["6","7","8","9","10","11"],
    stock: [[2,5,3,1,4,2]],
    description: "Deep blue slip-ons with a rounded toe and woven rope trim.", newArrival: true, featured: false
  },
  {
    id: 144, verified: true, availability: "InStock", name: "Ribbon Sun Hat", price: 9999, discountPercent: 27,
    category: "Accessories", collection: "Summer Collection", image: "images/summer/rr-s15.webp", shareImage: "images/share/rr-144.jpg",
    styleCode: "RR-S15", tags: "hats sun hats", colours: ["Natural"], sizes: ["One size"],
    stock: [[5]],
    description: "A wide woven brim meets a black ribbon tied in a bow.", newArrival: true, featured: false
  },
  {
    id: 145, verified: true, availability: "InStock", name: "Club Cap", price: 9999, discountPercent: 30,
    category: "Accessories", collection: "Summer Collection", image: "images/summer/rr-s16.webp", shareImage: "images/share/rr-145.jpg",
    styleCode: "RR-S16", tags: "hats caps baseball", colours: ["Forest Green"], sizes: ["One size"],
    stock: [[3]],
    description: "A curved brim and stitched green panels frame the gold wing emblem.", newArrival: true, featured: false
  },
  {
    id: 146, verified: true, availability: "InStock", name: "Harbour Tote", price: 9999, discountPercent: 25,
    category: "Accessories", collection: "Summer Collection", image: "images/summer/rr-s17.webp", shareImage: "images/share/rr-146.jpg",
    styleCode: "RR-S17", tags: "bags beach tote", colours: ["Cream"], sizes: ["One size"],
    stock: [[1]],
    description: "Navy handles and a contrasting base finish this roomy cream tote.", newArrival: true, featured: false
  },
  {
    id: 147, verified: true, availability: "InStock", name: "Amber Square Sunglasses", price: 9999, discountPercent: 16,
    category: "Accessories", collection: "Summer Collection", image: "images/summer/rr-s18.webp", shareImage: "images/share/rr-147.jpg",
    styleCode: "RR-S18", tags: "sunglasses eyewear shades", colours: ["Tortoise"], sizes: ["One size"],
    stock: [[4]],
    description: "A mottled tortoiseshell frame surrounds brown square lenses.", newArrival: true, featured: false
  },
].map(applyProductDiscount);

// One page per style. Each size and colour has a permanent stock code.
function selectionOf(p,colour,size) {
  const c=p.colours.indexOf(colour), s=p.sizes.indexOf(size);
  if (c<0 || s<0) return null;
  const sku="RR-"+String(p.id).padStart(3,"0")+"-"+String(c+1).padStart(2,"0")+"-"+String(s+1).padStart(2,"0");
  return {sku,colour,size,units:p.stock?.[c]?.[s] ?? 0};
}
function inventoryFor(p) {
  return p.colours.flatMap(colour=>p.sizes.map(size=>selectionOf(p,colour,size)));
}
function buyingTerms() {
  // Shared by the product page, Buy Now dialog, bag and checkout.
  const mark = path => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>`;
  return `<div class="buying-terms">
    <ul aria-label="Payment and returns">
      <li>${mark("M3 7h18v12H3zM3 11h18M6 15h3")}<span>Pay on Delivery is not available for any product.</span></li>
      <li>${mark("M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-7 8 2 2 4-4")}<span>Easy returns are available within 7 days of delivery.</span></li>
      <li>${mark("M4 8h11m2-4 4 4-3 3M20 16H9m-2 4-4-4 3-3M3 3l18 18")}<span>Exchanges are not available.</span></li>
    </ul>
    <a class="text-link" href="returns.html">Return policy</a>
  </div>`;
}

// The order here determines the seasonal display. Stock, sizes and prices
// always come from the main products array, including at checkout.
const winterIds = [
  112, 115, 118, 121, 122, 123, 124, 125, 126,
  113, 117, 120, 114, 116, 119, 127, 128, 129,
  103, 107, 111, 104, 106, 110, 105, 109, 108,
  6, 96, 26, 19, 88, 102, 17, 53, 8, 67, 4, 45, 5, 7, 98, 89
];
const summerIds = [
  130, 133, 136, 139, 140, 141, 142, 143, 144,
  131, 134, 137, 132, 135, 138, 145, 146, 147
];
const byId = new Map(products.map(p => [p.id,p]));
const winterProducts = winterIds.map(id=>byId.get(id)).filter(Boolean);
const summerProducts = summerIds.map(id=>byId.get(id)).filter(Boolean);
const seasons = {
  winter: {name:"Winter", items:winterProducts, ids:winterIds},
  summer: {name:"Summer", items:summerProducts, ids:summerIds}
};

// Keep the featured pieces together. A price sort uses the normal grid to
// keep prices in order across the entire collection.
function seasonalGridHTML(list, renderCard, season) {
  const firstOther = list.findIndex(p => !p.styleCode);
  const count = firstOther < 0 ? list.length : firstOther;
  if (!count) return list.map(renderCard).join("\n");
  const more = list.slice(count);
  return `<section class="season-arrivals" aria-labelledby="season-heading">
    <h2 id="season-heading">New ${season} styles</h2>
    <p>Choose a piece to buy online. Product images are AI illustrations.</p>
    <div class="product-grid">${list.slice(0,count).map(renderCard).join("\n")}</div>
  </section>${more.length ? `<h2 class="season-more">More ${season} pieces</h2>` : ""}
${more.map((p,i)=>renderCard(p,i+count)).join("\n")}`;
}

// The storefront, static pages and server all use price as the current selling price.
// Round the saving on a single piece before multiplying by the quantity.
function applyProductDiscount(item) {
  const rate = item.discountPercent ?? 0;
  if (rate === 0 || !item.verified) return item;
  if (!Number.isInteger(rate) || rate < 5 || rate > SALE_LIMIT) {
    throw new Error("Check discountPercent on RR-" + item.id);
  }
  return {
    ...item,
    originalPrice: item.price,
    price: item.price - Math.min(maxSaving(item.price), Math.round(item.price * rate / 100))
  };
}

// Use the same accessible price label in generated HTML and interactive views.
function productPriceHTML(item, qty = 1) {
  const format = price => "₹" + (price * qty).toLocaleString("en-IN");
  if (!item.originalPrice) return `<span>${format(item.price)}</span>`;
  return `<span class="sale-price"><strong><span class="sr-only">Sale price </span>${format(item.price)}</strong> <s><span class="sr-only">Original price </span>${format(item.originalPrice)}</s> <span class="sale-rate">${item.discountPercent}% off</span></span>`;
}

// Set verified: false for any new sample. Confirm pricing and stock before enabling sales.
// Use "OutOfStock" when a verified item sells out. See README.md before publishing.
const storeURL = "https://royalranchluxury.shop/";
function productInfo(p) {
  const path = "products/rr-" + p.id + "/";
  const url = storeURL + path;
  const available = ["InStock", "OutOfStock", "PreOrder"].includes(p.availability);
  const verified = p.verified === true && available && Number.isFinite(p.price) && p.price > 0;
  const colour = p.colours[0];
  const alt = p.alt || p.name + " in " + colour.toLowerCase() + ". " + p.description;
  const title = p.name + " in " + colour + " | Royal Ranch India";
  const description = p.name + " in " + colour.toLowerCase() + ". " + p.description;
  const image = storeURL + p.image;
  const shareImage = storeURL + (p.shareImage || p.image);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url + "#product",
    url,
    name: p.name,
    description: p.description,
    image: [image],
    sku: "RR-" + p.id,
    brand: {"@type": "Brand", name: "Royal Ranch"},
    category: p.category,
    color: p.colours,
    size: p.sizes
  };
  // Never publish sample prices or invented reviews as real offers.
  if (verified) {
    schema.offers = {
      "@type": "Offer",
      url,
      price: p.price,
      priceCurrency: "INR",
      availability: "https://schema.org/" + p.availability,
      seller: {"@type": "Organization", name: "Royal Ranch"}
    };
    if (p.originalPrice) {
      schema.offers.priceSpecification = {
        "@type": "UnitPriceSpecification",
        priceType: "https://schema.org/StrikethroughPrice",
        priceCurrency: "INR",
        price: p.originalPrice
      };
    }
  }
  return {path, url, title, description, alt, image, shareImage, schema, verified};
}

// The optional catalogue refresh utility reads the same data as the store.
if (typeof module !== "undefined") module.exports = {products, inventoryFor, selectionOf, buyingTerms, productInfo, productPriceHTML, storeURL, winterIds, winterProducts, summerIds, summerProducts, seasons, seasonalGridHTML};
