// Live catalogue. Update availability when an item sells out, then republish the site and payment server.
// Edit each block here to change the store. Use a unique, permanent id.
// Enter the original price in whole rupees. Set discountPercent to 5–20, or 0 to end a sale.
// Discounts were randomly assigned once. Keep them fixed across shoppers and refreshes.
// The first colour is the one shown in the photo.
// Change "newArrival" and "featured" to choose the homepage and New Arrivals items.
// Approved feedback is fetched from the hosted review service. Keep reviews out of this file.
const products = [
  {
    id: 1, verified: true, availability: "InStock", name: "Rana Goldwork Bandhgala", price: 189999, discountPercent: 18,
    category: "Men", collection: "The Royal Edit", image: "images/men-1.webp", shareImage: "images/share/rr-1.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Gold vines frame a fitted jacket with a stand collar and a single row of decorative buttons.", newArrival: true, featured: true
  },
  {
    id: 2, verified: true, availability: "InStock", name: "Noor Silk Saree", price: 249999, discountPercent: 12,
    category: "Women", collection: "The Wedding Edit", image: "images/women-1.webp", shareImage: "images/share/rr-2.jpg",
    colours: ["Champagne","Black"], sizes: ["One size"],
    description: "An intricately embroidered border follows the drape of luminous champagne silk.", newArrival: true, featured: true
  },
  {
    id: 3, verified: true, availability: "InStock", name: "Noor Top Handle Bag", price: 129999, discountPercent: 14,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-1.webp", shareImage: "images/share/rr-3.jpg",
    colours: ["Black"], sizes: ["One size"],
    description: "A structured silhouette with a curved top handle and a gold floral clasp.", newArrival: true, featured: true
  },
  {
    id: 4, verified: true, availability: "InStock", name: "Crest Velvet Loafers", price: 64999, discountPercent: 9,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-1.webp", shareImage: "images/share/rr-4.jpg",
    colours: ["Black"], sizes: ["6","7","8","9","10","11"],
    description: "Gold floral embroidery highlights a low black loafer with a rounded toe.", newArrival: true, featured: true
  },
  {
    id: 5, verified: true, availability: "InStock", name: "Yuvraj Sherwani", price: 56999, discountPercent: 7,
    category: "Kids", collection: "Little Royals", image: "images/kids-1.webp", shareImage: "images/share/rr-5.jpg",
    colours: ["Ivory","Blush"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A long buttoned coat with soft gold motifs, styled with ivory trousers.", newArrival: true, featured: false
  },
  {
    id: 6, verified: true, availability: "InStock", name: "Zeenat Velvet Blazer", price: 165999, discountPercent: 9,
    category: "Women", collection: "After Dark", image: "images/evening-1.webp", shareImage: "images/share/rr-6.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Gold embroidery across the shoulders and lapels of a tailored evening blazer.", newArrival: true, featured: false
  },
  {
    id: 7, verified: true, availability: "InStock", name: "Arav Nehru Waistcoat", price: 54999, discountPercent: 8,
    category: "Men", collection: "The Royal Edit", image: "images/men-2.webp", shareImage: "images/share/rr-7.jpg",
    colours: ["Olive","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A textured olive waistcoat over a pale kurta gives the set its quiet contrast.", newArrival: true, featured: false
  },
  {
    id: 8, verified: true, availability: "InStock", name: "Zoya Velvet Lehenga", price: 499999, discountPercent: 7,
    category: "Women", collection: "The Wedding Edit", image: "images/women-2.webp", shareImage: "images/share/rr-8.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A sweeping velvet skirt with gold floral medallions and a matching dupatta.", newArrival: true, featured: false
  },
  {
    id: 9, verified: true, availability: "InStock", name: "Jahan Pearl Jhumkas", price: 189999, discountPercent: 12,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-2.webp", shareImage: "images/share/rr-9.jpg",
    colours: ["Gold"], sizes: ["One size"],
    description: "Rows of pearl drops frame bell-shaped earrings with floral studs.", newArrival: true, featured: false
  },
  {
    id: 10, verified: true, availability: "InStock", name: "Chand Embroidered Juttis", price: 38999, discountPercent: 19,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-2.webp", shareImage: "images/share/rr-10.jpg",
    colours: ["Ivory"], sizes: ["3","4","5","6","7","8"],
    description: "Tiny gold blossoms decorate a pair of ivory flats.", newArrival: true, featured: false
  },
  {
    id: 11, verified: true, availability: "InStock", name: "Gulmini Anarkali", price: 47999, discountPercent: 15,
    category: "Kids", collection: "Little Royals", image: "images/kids-2.webp", shareImage: "images/share/rr-11.jpg",
    colours: ["Pink","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A full skirt with embroidered edging and a sheer pink dupatta.", newArrival: true, featured: true
  },
  {
    id: 12, verified: true, availability: "InStock", name: "Arjun Dinner Jacket", price: 139999, discountPercent: 7,
    category: "Men", collection: "After Dark", image: "images/evening-2.webp", shareImage: "images/share/rr-12.jpg",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A pale double-breasted jacket with contrasting buttons and a dark bow tie.", newArrival: true, featured: false
  },
  {
    id: 13, verified: true, availability: "InStock", name: "Neel Silk Sherwani", price: 165999, discountPercent: 13,
    category: "Men", collection: "The Wedding Edit", image: "images/men-3.webp", shareImage: "images/share/rr-13.jpg",
    colours: ["Blue","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A tonal woven pattern catches the light along the high neckline.", newArrival: true, featured: false
  },
  {
    id: 14, verified: true, availability: "InStock", name: "Zehra Embroidered Gown", price: 329999, discountPercent: 10,
    category: "Women", collection: "The Royal Edit", image: "images/women-3.webp", shareImage: "images/share/rr-14.jpg",
    colours: ["Emerald","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A full green skirt and a fitted bodice are scattered with tiny gold details.", newArrival: true, featured: false
  },
  {
    id: 15, verified: true, availability: "InStock", name: "Buta Pocket Square", price: 29999, discountPercent: 10,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-3.webp", shareImage: "images/share/rr-15.jpg",
    colours: ["Burgundy"], sizes: ["One size"],
    description: "A fine gold vine winds across a wine-coloured pocket square.", newArrival: true, featured: false
  },
  {
    id: 16, verified: true, availability: "InStock", name: "Rathore Buckle Loafers", price: 57999, discountPercent: 5,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-3.webp", shareImage: "images/share/rr-16.jpg",
    colours: ["Brown"], sizes: ["6","7","8","9","10","11"],
    description: "A burnished finish with a single strap and a square buckle.", newArrival: true, featured: false
  },
  {
    id: 17, verified: true, availability: "InStock", name: "Aadi Bandhgala", price: 49999, discountPercent: 5,
    category: "Kids", collection: "Little Royals", image: "images/kids-3.webp", shareImage: "images/share/rr-17.jpg",
    colours: ["Navy","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A smart stand collar with gold buttons and a neat pocket square.", newArrival: true, featured: false
  },
  {
    id: 18, verified: true, availability: "InStock", name: "Mahal Bridal Set", price: 1199999, discountPercent: 15,
    category: "Women", collection: "After Dark", image: "images/evening-3.webp", shareImage: "images/share/rr-18.jpg",
    colours: ["Gold","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Jewelled detailing covers a luminous skirt, blouse and matching veil.", newArrival: true, featured: false
  },
  {
    id: 19, verified: true, availability: "InStock", name: "Rumi Velvet Tuxedo", price: 139999, discountPercent: 13,
    category: "Men", collection: "The Royal Edit", image: "images/men-4.webp", shareImage: "images/share/rr-19.jpg",
    colours: ["Burgundy","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A dark shawl lapel sets off the richness of wine velvet.", newArrival: false, featured: false
  },
  {
    id: 20, verified: true, availability: "InStock", name: "Gul Floral Anarkali", price: 145999, discountPercent: 15,
    category: "Women", collection: "The Royal Edit", image: "images/women-4.webp", shareImage: "images/share/rr-20.jpg",
    colours: ["Pink","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Trailing flowers run from the embroidered bodice to a generous flared hem.", newArrival: false, featured: true
  },
  {
    id: 21, verified: true, availability: "InStock", name: "Aaina Evening Bag", price: 149999, discountPercent: 5,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-4.webp", shareImage: "images/share/rr-21.jpg",
    colours: ["Gold"], sizes: ["One size"],
    description: "An ornate round evening case with a crystal top closure and chain strap.", newArrival: false, featured: true
  },
  {
    id: 22, verified: true, availability: "InStock", name: "Naira Evening Sandals", price: 69999, discountPercent: 5,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-4.webp", shareImage: "images/share/rr-22.jpg",
    colours: ["Gold"], sizes: ["3","4","5","6","7","8"],
    description: "Fine ankle straps and slender high heels with a metallic finish.", newArrival: false, featured: false
  },
  {
    id: 23, verified: true, availability: "InStock", name: "Pari Festive Gown", price: 53999, discountPercent: 9,
    category: "Kids", collection: "Little Royals", image: "images/kids-4.webp", shareImage: "images/share/rr-23.jpg",
    colours: ["Green","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "Floral details decorate a long green gown with a flared skirt.", newArrival: false, featured: false
  },
  {
    id: 24, verified: true, availability: "InStock", name: "Sahil Evening Sherwani", price: 279999, discountPercent: 20,
    category: "Men", collection: "After Dark", image: "images/evening-4.webp", shareImage: "images/share/rr-24.jpg",
    colours: ["Emerald","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A long embroidered coat with a matching drape in deep green.", newArrival: false, featured: false
  },
  {
    id: 25, verified: true, availability: "InStock", name: "Kesar Embroidered Kurta", price: 49999, discountPercent: 9,
    category: "Men", collection: "The Royal Edit", image: "images/men-5.webp", shareImage: "images/share/rr-25.jpg",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Delicate embroidery follows the placket and sleeves of this relaxed kurta.", newArrival: false, featured: false
  },
  {
    id: 26, verified: true, availability: "InStock", name: "Ira Velvet Saree", price: 219999, discountPercent: 13,
    category: "Women", collection: "The Wedding Edit", image: "images/women-5.webp", shareImage: "images/share/rr-26.jpg",
    colours: ["Plum","Black"], sizes: ["One size"],
    description: "Deep plum velvet meets a delicate gold border and a matching blouse.", newArrival: false, featured: false
  },
  {
    id: 27, verified: true, availability: "InStock", name: "Zari Potli", price: 52999, discountPercent: 18,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-5.webp", shareImage: "images/share/rr-27.jpg",
    colours: ["Emerald"], sizes: ["One size"],
    description: "A gathered evening bag with a beaded handle and tasseled drawstrings.", newArrival: false, featured: false
  },
  {
    id: 28, verified: true, availability: "InStock", name: "Regent Leather Oxfords", price: 66999, discountPercent: 17,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-5.webp", shareImage: "images/share/rr-28.jpg",
    colours: ["Black"], sizes: ["6","7","8","9","10","11"],
    description: "A classic lace-up profile with a polished toe cap.", newArrival: false, featured: false
  },
  {
    id: 29, verified: true, availability: "InStock", name: "Ravi Kurta Set", price: 34999, discountPercent: 9,
    category: "Kids", collection: "Little Royals", image: "images/kids-5.webp", shareImage: "images/share/rr-29.jpg",
    colours: ["Gold","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A golden kurta with a short placket, paired with pale trousers.", newArrival: false, featured: false
  },
  {
    id: 30, verified: true, availability: "InStock", name: "Roshni Sequin Saree", price: 249999, discountPercent: 7,
    category: "Women", collection: "After Dark", image: "images/evening-5.webp", shareImage: "images/share/rr-30.jpg",
    colours: ["Red","Black"], sizes: ["One size"],
    description: "A ruby drape that catches the light with every step.", newArrival: false, featured: false
  },
  {
    id: 31, verified: true, availability: "InStock", name: "Gulab Floral Sherwani", price: 249999, discountPercent: 18,
    category: "Men", collection: "The Wedding Edit", image: "images/men-6.webp", shareImage: "images/share/rr-31.jpg",
    colours: ["Pink","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Fine floral detailing covers a rose ground, finished with a high collar.", newArrival: false, featured: false
  },
  {
    id: 32, verified: true, availability: "InStock", name: "Saba Kurta Set", price: 89999, discountPercent: 19,
    category: "Women", collection: "The Royal Edit", image: "images/women-6.webp", shareImage: "images/share/rr-32.jpg",
    colours: ["Blue","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Powder blue trousers and a flowing dupatta complement a long embroidered kurta.", newArrival: false, featured: false
  },
  {
    id: 33, verified: true, availability: "InStock", name: "Sultan Leather Briefcase", price: 119999, discountPercent: 8,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-6.webp", shareImage: "images/share/rr-33.jpg",
    colours: ["Brown"], sizes: ["One size"],
    description: "A structured work bag with twin straps, a top handle and brass-toned hardware.", newArrival: false, featured: false
  },
  {
    id: 34, verified: true, availability: "InStock", name: "Genda Bridal Juttis", price: 49999, discountPercent: 7,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-6.webp", shareImage: "images/share/rr-34.jpg",
    colours: ["Red"], sizes: ["3","4","5","6","7","8"],
    description: "Fine gold embroidery covers a deep red base with a softly pointed toe.", newArrival: false, featured: false
  },
  {
    id: 35, verified: true, availability: "InStock", name: "Leela Lehenga", price: 59999, discountPercent: 20,
    category: "Kids", collection: "Little Royals", image: "images/kids-6.webp", shareImage: "images/share/rr-35.jpg",
    colours: ["Lilac","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A lilac skirt with small flowers, a matching top and a light dupatta.", newArrival: false, featured: false
  },
  {
    id: 36, verified: true, availability: "InStock", name: "Rohan Evening Kurta", price: 84999, discountPercent: 14,
    category: "Men", collection: "After Dark", image: "images/evening-6.webp", shareImage: "images/share/rr-36.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "All-over tonal embroidery and a band collar on a dark evening kurta.", newArrival: false, featured: true
  },
  {
    id: 37, verified: true, availability: "InStock", name: "Arman Dinner Suit", price: 169999, discountPercent: 8,
    category: "Men", collection: "The Royal Edit", image: "images/men-7.webp", shareImage: "images/share/rr-37.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A satin lapel and single button draw a clean line across a crisp white shirt.", newArrival: false, featured: false
  },
  {
    id: 38, verified: true, availability: "InStock", name: "Maharani Bridal Lehenga", price: 1499999, discountPercent: 10,
    category: "Women", collection: "The Wedding Edit", image: "images/women-7.webp", shareImage: "images/share/rr-38.jpg",
    colours: ["Red","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An elaborate bridal set with layered botanical borders, a full skirt and a red veil.", newArrival: false, featured: false
  },
  {
    id: 39, verified: true, availability: "InStock", name: "Panna Pendant", price: 389999, discountPercent: 16,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-7.webp", shareImage: "images/share/rr-39.jpg",
    colours: ["Emerald"], sizes: ["One size"],
    description: "A vivid green centrepiece framed by a halo of pale stones.", newArrival: false, featured: false
  },
  {
    id: 40, verified: true, availability: "InStock", name: "Marina Suede Moccasins", price: 48999, discountPercent: 8,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-7.webp", shareImage: "images/share/rr-40.jpg",
    colours: ["Navy"], sizes: ["6","7","8","9","10","11"],
    description: "Deep blue slip-ons finished with visible pale stitching.", newArrival: false, featured: false
  },
  {
    id: 41, verified: true, availability: "InStock", name: "Raj Junior Tuxedo", price: 51999, discountPercent: 19,
    category: "Kids", collection: "Little Royals", image: "images/kids-7.webp", shareImage: "images/share/rr-41.jpg",
    colours: ["Black","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A miniature dinner suit with satin lapels and a bow tie.", newArrival: false, featured: false
  },
  {
    id: 42, verified: true, availability: "InStock", name: "Taara Beaded Gown", price: 469999, discountPercent: 12,
    category: "Women", collection: "After Dark", image: "images/evening-7.webp", shareImage: "images/share/rr-42.jpg",
    colours: ["Silver","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Silver beading fans out from the waist of this fitted gown.", newArrival: false, featured: false
  },
  {
    id: 43, verified: true, availability: "InStock", name: "Rahat Embroidered Kurta", price: 79999, discountPercent: 8,
    category: "Men", collection: "The Royal Edit", image: "images/men-8.webp", shareImage: "images/share/rr-43.jpg",
    colours: ["Brown","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A scattered gold motif along the collar and shoulders complements deep cocoa tones.", newArrival: false, featured: false
  },
  {
    id: 44, verified: true, availability: "InStock", name: "Raat Draped Gown", price: 219999, discountPercent: 6,
    category: "Women", collection: "The Royal Edit", image: "images/women-8.webp", shareImage: "images/share/rr-44.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Soft folds cascade from a sculpted bodice into a floor-length evening skirt.", newArrival: false, featured: false
  },
  {
    id: 45, verified: true, availability: "InStock", name: "Baagh Silk Scarf", price: 45999, discountPercent: 18,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-8.webp", shareImage: "images/share/rr-45.jpg",
    colours: ["Black"], sizes: ["One size"],
    description: "Gold botanical motifs and a detailed border on a dark silk ground.", newArrival: false, featured: false
  },
  {
    id: 46, verified: true, availability: "InStock", name: "Ana Embellished Pumps", price: 79999, discountPercent: 16,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-8.webp", shareImage: "images/share/rr-46.jpg",
    colours: ["Ivory"], sizes: ["3","4","5","6","7","8"],
    description: "A pointed evening heel with pale embroidered embellishments.", newArrival: false, featured: false
  },
  {
    id: 47, verified: true, availability: "InStock", name: "Asha Festive Dress", price: 68999, discountPercent: 12,
    category: "Kids", collection: "Little Royals", image: "images/kids-8.webp", shareImage: "images/share/rr-47.jpg",
    colours: ["Ivory","Blush"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A layered festive dress with a soft gold border and delicate sleeves.", newArrival: false, featured: false
  },
  {
    id: 48, verified: true, availability: "InStock", name: "Neil Tuxedo", price: 169999, discountPercent: 5,
    category: "Men", collection: "After Dark", image: "images/evening-8.webp", shareImage: "images/share/rr-48.jpg",
    colours: ["Navy","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A midnight blue dinner jacket with a lustrous shawl collar.", newArrival: false, featured: false
  },
  {
    id: 49, verified: true, availability: "InStock", name: "Sheesh Brocade Sherwani", price: 349999, discountPercent: 15,
    category: "Men", collection: "The Wedding Edit", image: "images/men-9.webp", shareImage: "images/share/rr-49.jpg",
    colours: ["Gold","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An all-over brocade motif gives this wedding coat a sculpted profile.", newArrival: false, featured: false
  },
  {
    id: 50, verified: true, availability: "InStock", name: "Meera Banarasi Saree", price: 169999, discountPercent: 20,
    category: "Women", collection: "The Wedding Edit", image: "images/women-9.webp", shareImage: "images/share/rr-50.jpg",
    colours: ["Green","Black"], sizes: ["One size"],
    description: "Gold motifs run through a deep green drape with a broad woven border.", newArrival: false, featured: false
  },
  {
    id: 51, verified: true, availability: "InStock", name: "Ruby Garden Bangles", price: 299999, discountPercent: 19,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-9.webp", shareImage: "images/share/rr-51.jpg",
    colours: ["Red"], sizes: ["One size"],
    description: "A matched pair with floral edges and rows of deep red stones.", newArrival: false, featured: false
  },
  {
    id: 52, verified: true, availability: "InStock", name: "Dune Leather Sandals", price: 31999, discountPercent: 9,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-9.webp", shareImage: "images/share/rr-52.jpg",
    colours: ["Tan"], sizes: ["6","7","8","9","10","11"],
    description: "Decorative cutwork runs along broad tan straps.", newArrival: false, featured: false
  },
  {
    id: 53, verified: true, availability: "InStock", name: "Dev Waistcoat Set", price: 39999, discountPercent: 12,
    category: "Kids", collection: "Little Royals", image: "images/kids-9.webp", shareImage: "images/share/rr-53.jpg",
    colours: ["Blue","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A powder blue waistcoat over a white kurta and matching trousers.", newArrival: false, featured: false
  },
  {
    id: 54, verified: true, availability: "InStock", name: "Mehr Lace Kaftan", price: 114999, discountPercent: 12,
    category: "Women", collection: "After Dark", image: "images/evening-9.webp", shareImage: "images/share/rr-54.jpg",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Fluid sleeves and delicate floral lace on a soft ivory ground.", newArrival: false, featured: false
  },
  {
    id: 55, verified: true, availability: "InStock", name: "Veer Evening Shirt", price: 39999, discountPercent: 6,
    category: "Men", collection: "The Royal Edit", image: "images/men-10.webp", shareImage: "images/share/rr-55.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Tonal embroidery sweeps across an open collar and relaxed sleeves.", newArrival: false, featured: false
  },
  {
    id: 56, verified: true, availability: "InStock", name: "Tara Pearl Lehenga", price: 549999, discountPercent: 20,
    category: "Women", collection: "The Wedding Edit", image: "images/women-10.webp", shareImage: "images/share/rr-56.jpg",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Pearl-toned embroidery forms a lattice of flowers across a full skirt.", newArrival: false, featured: false
  },
  {
    id: 57, verified: true, availability: "InStock", name: "Moti Frame Clutch", price: 76999, discountPercent: 11,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-10.webp", shareImage: "images/share/rr-57.jpg",
    colours: ["Ivory"], sizes: ["One size"],
    description: "A small ivory evening clutch with gold sprigs and a top clasp.", newArrival: false, featured: false
  },
  {
    id: 58, verified: true, availability: "InStock", name: "Bagh Garden Juttis", price: 41999, discountPercent: 9,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-10.webp", shareImage: "images/share/rr-58.jpg",
    colours: ["Emerald"], sizes: ["3","4","5","6","7","8"],
    description: "Gold floral vines cover a deep green flat.", newArrival: false, featured: false
  },
  {
    id: 59, verified: true, availability: "InStock", name: "Kiran Lehenga", price: 55999, discountPercent: 7,
    category: "Kids", collection: "Little Royals", image: "images/kids-10.webp", shareImage: "images/share/rr-59.jpg",
    colours: ["Yellow","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "Silver-toned flowers pick up the light on a bright yellow skirt.", newArrival: false, featured: false
  },
  {
    id: 60, verified: true, availability: "InStock", name: "Aakash Silk Kurta", price: 62999, discountPercent: 13,
    category: "Men", collection: "After Dark", image: "images/evening-10.webp", shareImage: "images/share/rr-60.jpg",
    colours: ["Blue","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A pale blue kurta with a broad embroidered placket and collar.", newArrival: false, featured: false
  },
  {
    id: 61, verified: true, availability: "InStock", name: "Ayaan Kurta", price: 46999, discountPercent: 17,
    category: "Men", collection: "The Royal Edit", image: "images/men-11.webp", shareImage: "images/share/rr-61.jpg",
    colours: ["Sage","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Fine threadwork and a soft green weave for a daytime celebration.", newArrival: false, featured: false
  },
  {
    id: 62, verified: true, availability: "InStock", name: "Sona Cocktail Dress", price: 149999, discountPercent: 11,
    category: "Women", collection: "The Royal Edit", image: "images/women-11.webp", shareImage: "images/share/rr-62.jpg",
    colours: ["Gold","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A shimmering fitted dress with trailing detail and a softly curved hem.", newArrival: false, featured: false
  },
  {
    id: 63, verified: true, availability: "InStock", name: "Imperial Buckle Belt", price: 51999, discountPercent: 16,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-11.webp", shareImage: "images/share/rr-63.jpg",
    colours: ["Black"], sizes: ["30","32","34","36","38"],
    description: "A textured black strap with a carved gold-tone buckle.", newArrival: false, featured: false
  },
  {
    id: 64, verified: true, availability: "InStock", name: "Windsor Leather Brogues", price: 72999, discountPercent: 11,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-11.webp", shareImage: "images/share/rr-64.jpg",
    colours: ["Burgundy"], sizes: ["6","7","8","9","10","11"],
    description: "Perforated wingtip details trace the toe of a polished lace-up.", newArrival: false, featured: false
  },
  {
    id: 65, verified: true, availability: "InStock", name: "Shaan Sherwani", price: 62999, discountPercent: 19,
    category: "Kids", collection: "Little Royals", image: "images/kids-11.webp", shareImage: "images/share/rr-65.jpg",
    colours: ["Burgundy","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A festive coat with a neat button front and pale trousers.", newArrival: false, featured: false
  },
  {
    id: 66, verified: true, availability: "InStock", name: "Nargis Anarkali", price: 229999, discountPercent: 15,
    category: "Women", collection: "After Dark", image: "images/evening-11.webp", shareImage: "images/share/rr-66.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Bold gold botanical embroidery frames the waist and sleeve of a long dress.", newArrival: false, featured: false
  },
  {
    id: 67, verified: true, availability: "InStock", name: "Samar Double-Breasted Jacket", price: 149999, discountPercent: 5,
    category: "Men", collection: "The Royal Edit", image: "images/men-12.webp", shareImage: "images/share/rr-67.jpg",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A wide lapel and warm metallic buttons frame a soft, double-breasted jacket.", newArrival: false, featured: false
  },
  {
    id: 68, verified: true, availability: "InStock", name: "Rooh Silk Saree", price: 179999, discountPercent: 20,
    category: "Women", collection: "The Wedding Edit", image: "images/women-12.webp", shareImage: "images/share/rr-68.jpg",
    colours: ["Pink","Black"], sizes: ["One size"],
    description: "A rose silk drape with a wide border that reflects a warm golden sheen.", newArrival: false, featured: false
  },
  {
    id: 69, verified: true, availability: "InStock", name: "Amber Sunglasses", price: 43999, discountPercent: 17,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-12.webp", shareImage: "images/share/rr-69.jpg",
    colours: ["Brown"], sizes: ["One size"],
    description: "A warm tortoiseshell frame paired with dark rounded lenses.", newArrival: false, featured: false
  },
  {
    id: 70, verified: true, availability: "InStock", name: "Noir Slingbacks", price: 76999, discountPercent: 10,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-12.webp", shareImage: "images/share/rr-70.jpg",
    colours: ["Black"], sizes: ["3","4","5","6","7","8"],
    description: "A gold embellishment at the toe and a slim strap at the heel.", newArrival: false, featured: false
  },
  {
    id: 71, verified: true, availability: "InStock", name: "Nisha Party Dress", price: 44999, discountPercent: 18,
    category: "Kids", collection: "Little Royals", image: "images/kids-12.webp", shareImage: "images/share/rr-71.jpg",
    colours: ["Navy","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A sheer overlay with gold sprigs and a broad embroidered border.", newArrival: false, featured: false
  },
  {
    id: 72, verified: true, availability: "InStock", name: "Rang Waistcoat Set", price: 95999, discountPercent: 13,
    category: "Men", collection: "After Dark", image: "images/evening-12.webp", shareImage: "images/share/rr-72.jpg",
    colours: ["Red","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A vivid brocade waistcoat with a pale long-sleeved kurta.", newArrival: false, featured: false
  },
  {
    id: 73, verified: true, availability: "InStock", name: "Agni Kurta", price: 44999, discountPercent: 14,
    category: "Men", collection: "The Royal Edit", image: "images/men-13.webp", shareImage: "images/share/rr-73.jpg",
    colours: ["Rust","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A narrow embroidered placket brings a little shine to a warm terracotta weave.", newArrival: false, featured: false
  },
  {
    id: 74, verified: true, availability: "InStock", name: "Saira Gold Border Saree", price: 259999, discountPercent: 6,
    category: "Women", collection: "The Wedding Edit", image: "images/women-13.webp", shareImage: "images/share/rr-74.jpg",
    colours: ["Black","Ivory"], sizes: ["One size"],
    description: "A black drape with gold sprigs and an ornate, scalloped border.", newArrival: false, featured: false
  },
  {
    id: 75, verified: true, availability: "InStock", name: "Sandstone Leather Tote", price: 98999, discountPercent: 11,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-13.webp", shareImage: "images/share/rr-75.jpg",
    colours: ["Tan"], sizes: ["One size"],
    description: "Tall handles and clean seams give this everyday tote its shape.", newArrival: false, featured: false
  },
  {
    id: 76, verified: true, availability: "InStock", name: "Darbar Wedding Mojaris", price: 51999, discountPercent: 6,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-13.webp", shareImage: "images/share/rr-76.jpg",
    colours: ["Ivory"], sizes: ["6","7","8","9","10","11"],
    description: "Warm ivory brocade and curled toes for a wedding sherwani.", newArrival: false, featured: false
  },
  {
    id: 77, verified: true, availability: "InStock", name: "Basant Kurta", price: 29999, discountPercent: 18,
    category: "Kids", collection: "Little Royals", image: "images/kids-13.webp", shareImage: "images/share/rr-77.jpg",
    colours: ["Sage","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A pale green kurta with a stitched placket and ivory trousers.", newArrival: false, featured: false
  },
  {
    id: 78, verified: true, availability: "InStock", name: "Indigo Sequin Saree", price: 239999, discountPercent: 17,
    category: "Women", collection: "After Dark", image: "images/evening-13.webp", shareImage: "images/share/rr-78.jpg",
    colours: ["Navy","Ivory"], sizes: ["One size"],
    description: "Midnight blue sequins and a narrow silver border follow a sweeping drape.", newArrival: false, featured: false
  },
  {
    id: 79, verified: true, availability: "InStock", name: "Kabir Nehru Set", price: 72999, discountPercent: 11,
    category: "Men", collection: "The Royal Edit", image: "images/men-14.webp", shareImage: "images/share/rr-79.jpg",
    colours: ["Navy","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An ink blue waistcoat with a folded pocket square sits over an ivory kurta.", newArrival: false, featured: false
  },
  {
    id: 80, verified: true, availability: "InStock", name: "Sitara Kurta Set", price: 84999, discountPercent: 14,
    category: "Women", collection: "The Royal Edit", image: "images/women-14.webp", shareImage: "images/share/rr-80.jpg",
    colours: ["Rust","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A straight kurta and softly tapered trousers edged with metallic thread.", newArrival: false, featured: false
  },
  {
    id: 81, verified: true, availability: "InStock", name: "Darbar Cufflinks", price: 54999, discountPercent: 13,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-14.webp", shareImage: "images/share/rr-81.jpg",
    colours: ["Gold"], sizes: ["One size"],
    description: "A pair of round cufflinks with an ornate floral face.", newArrival: false, featured: false
  },
  {
    id: 82, verified: true, availability: "InStock", name: "Pankh Beaded Sandals", price: 35999, discountPercent: 17,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-14.webp", shareImage: "images/share/rr-82.jpg",
    colours: ["Peach"], sizes: ["3","4","5","6","7","8"],
    description: "Decorated straps fan across a flat open sandal.", newArrival: false, featured: false
  },
  {
    id: 83, verified: true, availability: "InStock", name: "Rani Festive Dress", price: 58999, discountPercent: 10,
    category: "Kids", collection: "Little Royals", image: "images/kids-14.webp", shareImage: "images/share/rr-83.jpg",
    colours: ["Red","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A bright red dress with gold flowers and a flared hem.", newArrival: false, featured: false
  },
  {
    id: 84, verified: true, availability: "InStock", name: "Shahi Goldwork Sherwani", price: 389999, discountPercent: 18,
    category: "Men", collection: "After Dark", image: "images/evening-14.webp", shareImage: "images/share/rr-84.jpg",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An all-over pattern of gold vines and blossoms on a black wedding coat.", newArrival: false, featured: false
  },
  {
    id: 85, verified: true, availability: "InStock", name: "Mehr Woven Bandhgala", price: 159999, discountPercent: 17,
    category: "Men", collection: "The Royal Edit", image: "images/men-15.webp", shareImage: "images/share/rr-85.jpg",
    colours: ["Charcoal","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A tone-on-tone floral pattern runs across a close-fitting jacket.", newArrival: false, featured: false
  },
  {
    id: 86, verified: true, availability: "InStock", name: "Falak Floral Lehenga", price: 385999, discountPercent: 6,
    category: "Women", collection: "The Wedding Edit", image: "images/women-15.webp", shareImage: "images/share/rr-86.jpg",
    colours: ["Lilac","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A sheer dupatta and pale metallic florals soften a lilac skirt.", newArrival: false, featured: false
  },
  {
    id: 87, verified: true, availability: "InStock", name: "Amara Saddle Bag", price: 115999, discountPercent: 14,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-15.webp", shareImage: "images/share/rr-87.jpg",
    colours: ["Red"], sizes: ["One size"],
    description: "Rounded red leather with a slim top handle and gold closure.", newArrival: false, featured: false
  },
  {
    id: 88, verified: true, availability: "InStock", name: "Aravali Chelsea Boots", price: 88999, discountPercent: 11,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-15.webp", shareImage: "images/share/rr-88.jpg",
    colours: ["Brown"], sizes: ["6","7","8","9","10","11"],
    description: "Soft brown suede and elastic side panels rise just above the ankle.", newArrival: false, featured: false
  },
  {
    id: 89, verified: true, availability: "InStock", name: "Aman Waistcoat Set", price: 42999, discountPercent: 10,
    category: "Kids", collection: "Little Royals", image: "images/kids-15.webp", shareImage: "images/share/rr-89.jpg",
    colours: ["Peach","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A floral waistcoat and a soft cream kurta for daytime occasions.", newArrival: false, featured: false
  },
  {
    id: 90, verified: true, availability: "InStock", name: "Aarohi Palazzo Set", price: 149999, discountPercent: 15,
    category: "Women", collection: "After Dark", image: "images/evening-15.webp", shareImage: "images/share/rr-90.jpg",
    colours: ["Peach","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Peach embroidery and a sheer wrap paired with wide trousers.", newArrival: false, featured: false
  },
  {
    id: 91, verified: true, availability: "InStock", name: "Suraj Brocade Kurta", price: 65999, discountPercent: 16,
    category: "Men", collection: "The Royal Edit", image: "images/men-16.webp", shareImage: "images/share/rr-91.jpg",
    colours: ["Ochre","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Golden thread draws a pattern of small flowers against a turmeric ground.", newArrival: false, featured: false
  },
  {
    id: 92, verified: true, availability: "InStock", name: "Anaya Satin Gown", price: 189999, discountPercent: 19,
    category: "Women", collection: "The Royal Edit", image: "images/women-16.webp", shareImage: "images/share/rr-92.jpg",
    colours: ["Red","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A gathered waist and softly curved neckline shape a fluid satin gown.", newArrival: false, featured: false
  },
  {
    id: 93, verified: true, availability: "InStock", name: "Maharani Choker", price: 1299999, discountPercent: 14,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-16.webp", shareImage: "images/share/rr-93.jpg",
    colours: ["Emerald"], sizes: ["One size"],
    description: "A wide bridal collar set with green centre stones and hanging drops.", newArrival: false, featured: false
  },
  {
    id: 94, verified: true, availability: "InStock", name: "Sitara Crystal Heels", price: 95999, discountPercent: 14,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-16.webp", shareImage: "images/share/rr-94.jpg",
    colours: ["Silver"], sizes: ["3","4","5","6","7","8"],
    description: "A crystal finish and slim heel frame a pointed toe.", newArrival: false, featured: false
  },
  {
    id: 95, verified: true, availability: "InStock", name: "Dia Celebration Gown", price: 63999, discountPercent: 16,
    category: "Kids", collection: "Little Royals", image: "images/kids-16.webp", shareImage: "images/share/rr-95.jpg",
    colours: ["Blue","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A long pale blue dress with a full skirt and fine gold detail.", newArrival: false, featured: false
  },
  {
    id: 96, verified: true, availability: "InStock", name: "Zain Wool Blazer", price: 135999, discountPercent: 16,
    category: "Men", collection: "After Dark", image: "images/evening-16.webp", shareImage: "images/share/rr-96.jpg",
    colours: ["Brown","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Dark buttons and broad lapels bring structure to a warm brown jacket.", newArrival: false, featured: false
  },
  {
    id: 97, verified: true, availability: "InStock", name: "Aarav Palace Sherwani", price: 289999, discountPercent: 13,
    category: "Men", collection: "The Wedding Edit", image: "images/category-1.webp", shareImage: "images/share/rr-97.jpg",
    colours: ["Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Light catches the textured thread of a high-collared ivory wedding coat.", newArrival: false, featured: false
  },
  {
    id: 98, verified: true, availability: "InStock", name: "Jodhpur Bridal Lehenga", price: 899999, discountPercent: 6,
    category: "Women", collection: "The Wedding Edit", image: "images/category-2.webp", shareImage: "images/share/rr-98.jpg",
    colours: ["Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Deep wine velvet with an ornate border, paired with a matching veil.", newArrival: false, featured: false
  },
  {
    id: 99, verified: true, availability: "InStock", name: "Utsav Sibling Set", price: 117999, discountPercent: 12,
    category: "Kids", collection: "Little Royals", image: "images/category-3.webp", shareImage: "images/share/rr-99.jpg",
    colours: ["Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A coordinated pair of festive looks in blush and ivory. Confirm both sizes with our stylist.", newArrival: false, featured: false
  },
  {
    id: 100, verified: true, availability: "InStock", name: "Raja Tassel Loafers", price: 74999, discountPercent: 8,
    category: "Footwear", collection: "Finishing Touches", image: "images/category-4.webp", shareImage: "images/share/rr-100.jpg",
    colours: ["Brown"], sizes: ["3","4","5","6","7","8"],
    description: "A hand-finished look with double leather tassels and a low stacked heel.", newArrival: false, featured: false
  },
  {
    id: 101, verified: true, availability: "InStock", name: "Rani Quilted Bag", price: 159999, discountPercent: 6,
    category: "Accessories", collection: "Finishing Touches", image: "images/category-5.webp", shareImage: "images/share/rr-101.jpg",
    colours: ["Black"], sizes: ["One size"],
    description: "A quilted top-handle bag with a broad gold clasp and curved flap.", newArrival: false, featured: false
  },
  {
    id: 102, verified: true, availability: "InStock", name: "Bel Embroidered Stole", price: 98999, discountPercent: 20,
    category: "Accessories", collection: "Finishing Touches", image: "images/category-6.webp", shareImage: "images/share/rr-102.jpg",
    colours: ["Black"], sizes: ["One size"],
    description: "Gold vines and embroidered blossoms wind along a black silk border.", newArrival: false, featured: false
  },
  {
    id: 103, verified: true, availability: "InStock", name: "Ivory Cable-Knit Sweater", price: 29999, discountPercent: 0,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w01.webp", shareImage: "images/share/rr-103.jpg",
    styleCode: "RR-W01", tags: "sweaters jumper pullover knitwear", colours: ["Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A cream crew neck with braided knit panels and ribbed cuffs.", newArrival: true, featured: false
  },
  {
    id: 104, verified: true, availability: "InStock", name: "Camel Belted Coat", price: 69999, discountPercent: 0,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w02.webp", shareImage: "images/share/rr-104.jpg",
    styleCode: "RR-W02", tags: "coats long coat wrap", colours: ["Camel"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A camel coat with a tie belt, deep lapels and side pockets.", newArrival: true, featured: false
  },
  {
    id: 105, verified: true, availability: "InStock", name: "Burgundy Puffer Jacket", price: 49999, discountPercent: 0,
    category: "Women", collection: "Winter Collection", image: "images/winter/rr-w03.webp", shareImage: "images/share/rr-105.jpg",
    styleCode: "RR-W03", tags: "jackets puffer", colours: ["Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A wine red quilted jacket with a high collar and a centre zip.", newArrival: true, featured: false
  },
  {
    id: 106, verified: true, availability: "InStock", name: "Forest Ribbed Sweater", price: 29999, discountPercent: 0,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w04.webp", shareImage: "images/share/rr-106.jpg",
    styleCode: "RR-W04", tags: "sweaters jumper pullover knitwear", colours: ["Forest Green"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A forest green turtleneck with vertical ribbing and a folded collar.", newArrival: true, featured: false
  },
  {
    id: 107, verified: true, availability: "InStock", name: "Charcoal Overcoat", price: 69999, discountPercent: 0,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w05.webp", shareImage: "images/share/rr-107.jpg",
    styleCode: "RR-W05", tags: "coats overcoats long coat", colours: ["Charcoal"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A long double-breasted coat with wide lapels and dark buttons.", newArrival: true, featured: false
  },
  {
    id: 108, verified: true, availability: "InStock", name: "Cognac Flight Jacket", price: 49999, discountPercent: 0,
    category: "Men", collection: "Winter Collection", image: "images/winter/rr-w06.webp", shareImage: "images/share/rr-108.jpg",
    styleCode: "RR-W06", tags: "jackets bomber aviator", colours: ["Cognac"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A brown flight jacket with a contrasting cream collar and zip front.", newArrival: true, featured: false
  },
  {
    id: 109, verified: true, availability: "InStock", name: "Rust Cable-Knit Sweater", price: 29999, discountPercent: 0,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w07.webp", shareImage: "images/share/rr-109.jpg",
    styleCode: "RR-W07", tags: "sweaters jumper pullover knitwear boys", colours: ["Rust"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A rust orange crew neck with braided panels and a ribbed hem.", newArrival: true, featured: false
  },
  {
    id: 110, verified: true, availability: "InStock", name: "Ruby Button Coat", price: 69999, discountPercent: 0,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w08.webp", shareImage: "images/share/rr-110.jpg",
    styleCode: "RR-W08", tags: "coats girls double-breasted", colours: ["Red"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A red flared coat with a rounded collar and two rows of black buttons.", newArrival: true, featured: false
  },
  {
    id: 111, verified: true, availability: "InStock", name: "Navy Hooded Jacket", price: 49999, discountPercent: 0,
    category: "Kids", collection: "Winter Collection", image: "images/winter/rr-w09.webp", shareImage: "images/share/rr-111.jpg",
    styleCode: "RR-W09", tags: "jackets puffer boys", colours: ["Navy"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A navy puffer with a hood, a zip front and horizontal quilting.", newArrival: true, featured: false
  },
].map(applyProductDiscount);

// Change this list of existing product IDs to curate the Winter Collection.
// Keep each ID once. Prices, variants and stock come from the original item.
const winterIds = [103, 107, 111, 104, 106, 110, 105, 109, 108, 6, 96, 26, 19, 88, 102, 17, 53, 8, 67, 4, 45, 5, 7, 98, 89];
const winterProducts = winterIds.map(id => products.find(item => item.id === id)).filter(Boolean);

// Keep the nine featured pieces together on the default Winter page. A price
// sort uses the normal grid so prices stay in order across the entire result.
function winterGridHTML(list, renderCard) {
  const firstOther = list.findIndex(p => !p.styleCode);
  const count = firstOther < 0 ? list.length : firstOther;
  if (!count) return list.map(renderCard).join("\n");
  const more = list.slice(count);
  return `<section class="winter-arrivals" aria-labelledby="winter-heading">
    <h2 id="winter-heading">New winter styles</h2>
    <p>Choose a size to buy online. Product images are AI illustrations.</p>
    <div class="product-grid">${list.slice(0,count).map(renderCard).join("\n")}</div>
  </section>${more.length ? '<h2 class="winter-more">More winter pieces</h2>' : ""}
  ${more.map((p,i)=>renderCard(p,i+count)).join("\n")}`;
}

// The storefront, static pages and server all use price as the current selling price.
// Round the saving on a single piece before multiplying by the quantity.
function applyProductDiscount(item) {
  const rate = item.discountPercent ?? 0;
  if (rate === 0 || !item.verified) return item;
  if (!Number.isInteger(rate) || rate < 5 || rate > 20) {
    throw new Error("Check discountPercent on RR-" + item.id);
  }
  return {
    ...item,
    originalPrice: item.price,
    price: item.price - Math.round(item.price * rate / 100)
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
if (typeof module !== "undefined") module.exports = {products, productInfo, productPriceHTML, storeURL, winterIds, winterProducts, winterGridHTML};
