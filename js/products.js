// Sample stock. Edit each block here to change the store. Use a unique, permanent id.
// Prices are whole rupees. The first colour is the one shown in the photo.
// Change "newArrival" and "featured" to choose the homepage and New Arrivals items.
// Add verified feedback only, for example reviews: [{ name: "Initials", text: "Customer's words" }].
const products = [
  {
    id: 1, name: "Rana Goldwork Bandhgala", price: 189999,
    category: "Men", collection: "The Royal Edit", image: "images/men-1.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Gold vines frame a fitted jacket with a stand collar and a single row of decorative buttons.", newArrival: true, featured: true
  },
  {
    id: 2, name: "Noor Silk Saree", price: 249999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-1.webp",
    colours: ["Champagne","Black"], sizes: ["One size"],
    description: "An intricately embroidered border follows the drape of luminous champagne silk.", newArrival: true, featured: true
  },
  {
    id: 3, name: "Noor Top Handle Bag", price: 129999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-1.webp",
    colours: ["Black"], sizes: ["One size"],
    description: "A structured silhouette with a curved top handle and a gold floral clasp.", newArrival: true, featured: true
  },
  {
    id: 4, name: "Crest Velvet Loafers", price: 64999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-1.webp",
    colours: ["Black"], sizes: ["6","7","8","9","10","11"],
    description: "Gold floral embroidery highlights a low black loafer with a rounded toe.", newArrival: true, featured: true
  },
  {
    id: 5, name: "Yuvraj Sherwani", price: 56999,
    category: "Kids", collection: "Little Royals", image: "images/kids-1.webp",
    colours: ["Ivory","Blush"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A long buttoned coat with soft gold motifs, styled with ivory trousers.", newArrival: true, featured: false
  },
  {
    id: 6, name: "Zeenat Velvet Blazer", price: 165999,
    category: "Women", collection: "After Dark", image: "images/evening-1.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Gold embroidery across the shoulders and lapels of a tailored evening blazer.", newArrival: true, featured: false
  },
  {
    id: 7, name: "Arav Nehru Waistcoat", price: 54999,
    category: "Men", collection: "The Royal Edit", image: "images/men-2.webp",
    colours: ["Olive","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A textured olive waistcoat over a pale kurta gives the set its quiet contrast.", newArrival: true, featured: false
  },
  {
    id: 8, name: "Zoya Velvet Lehenga", price: 499999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-2.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A sweeping velvet skirt with gold floral medallions and a matching dupatta.", newArrival: true, featured: false
  },
  {
    id: 9, name: "Jahan Pearl Jhumkas", price: 189999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-2.webp",
    colours: ["Gold"], sizes: ["One size"],
    description: "Rows of pearl drops frame bell-shaped earrings with floral studs.", newArrival: true, featured: false
  },
  {
    id: 10, name: "Chand Embroidered Juttis", price: 38999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-2.webp",
    colours: ["Ivory"], sizes: ["3","4","5","6","7","8"],
    description: "Tiny gold blossoms decorate a pair of ivory flats.", newArrival: true, featured: false
  },
  {
    id: 11, name: "Gulmini Anarkali", price: 47999,
    category: "Kids", collection: "Little Royals", image: "images/kids-2.webp",
    colours: ["Pink","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A full skirt with embroidered edging and a sheer pink dupatta.", newArrival: true, featured: true
  },
  {
    id: 12, name: "Arjun Dinner Jacket", price: 139999,
    category: "Men", collection: "After Dark", image: "images/evening-2.webp",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A pale double-breasted jacket with contrasting buttons and a dark bow tie.", newArrival: true, featured: false
  },
  {
    id: 13, name: "Neel Silk Sherwani", price: 165999,
    category: "Men", collection: "The Wedding Edit", image: "images/men-3.webp",
    colours: ["Blue","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A tonal woven pattern catches the light along the high neckline.", newArrival: true, featured: false
  },
  {
    id: 14, name: "Zehra Embroidered Gown", price: 329999,
    category: "Women", collection: "The Royal Edit", image: "images/women-3.webp",
    colours: ["Emerald","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A full green skirt and a fitted bodice are scattered with tiny gold details.", newArrival: true, featured: false
  },
  {
    id: 15, name: "Buta Pocket Square", price: 29999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-3.webp",
    colours: ["Burgundy"], sizes: ["One size"],
    description: "A fine gold vine winds across a wine-coloured pocket square.", newArrival: true, featured: false
  },
  {
    id: 16, name: "Rathore Buckle Loafers", price: 57999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-3.webp",
    colours: ["Brown"], sizes: ["6","7","8","9","10","11"],
    description: "A burnished finish with a single strap and a square buckle.", newArrival: true, featured: false
  },
  {
    id: 17, name: "Aadi Bandhgala", price: 49999,
    category: "Kids", collection: "Little Royals", image: "images/kids-3.webp",
    colours: ["Navy","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A smart stand collar with gold buttons and a neat pocket square.", newArrival: true, featured: false
  },
  {
    id: 18, name: "Mahal Bridal Set", price: 1199999,
    category: "Women", collection: "After Dark", image: "images/evening-3.webp",
    colours: ["Gold","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Jewelled detailing covers a luminous skirt, blouse and matching veil.", newArrival: true, featured: false
  },
  {
    id: 19, name: "Rumi Velvet Tuxedo", price: 139999,
    category: "Men", collection: "The Royal Edit", image: "images/men-4.webp",
    colours: ["Burgundy","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A dark shawl lapel sets off the richness of wine velvet.", newArrival: false, featured: false
  },
  {
    id: 20, name: "Gul Floral Anarkali", price: 145999,
    category: "Women", collection: "The Royal Edit", image: "images/women-4.webp",
    colours: ["Pink","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Trailing flowers run from the embroidered bodice to a generous flared hem.", newArrival: false, featured: true
  },
  {
    id: 21, name: "Aaina Evening Bag", price: 149999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-4.webp",
    colours: ["Gold"], sizes: ["One size"],
    description: "An ornate round evening case with a crystal top closure and chain strap.", newArrival: false, featured: true
  },
  {
    id: 22, name: "Naira Evening Sandals", price: 69999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-4.webp",
    colours: ["Gold"], sizes: ["3","4","5","6","7","8"],
    description: "Fine ankle straps and slender high heels with a metallic finish.", newArrival: false, featured: false
  },
  {
    id: 23, name: "Pari Festive Gown", price: 53999,
    category: "Kids", collection: "Little Royals", image: "images/kids-4.webp",
    colours: ["Green","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "Floral details decorate a long green gown with a flared skirt.", newArrival: false, featured: false
  },
  {
    id: 24, name: "Sahil Evening Sherwani", price: 279999,
    category: "Men", collection: "After Dark", image: "images/evening-4.webp",
    colours: ["Emerald","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A long embroidered coat with a matching drape in deep green.", newArrival: false, featured: false
  },
  {
    id: 25, name: "Kesar Embroidered Kurta", price: 49999,
    category: "Men", collection: "The Royal Edit", image: "images/men-5.webp",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Delicate embroidery follows the placket and sleeves of this relaxed kurta.", newArrival: false, featured: false
  },
  {
    id: 26, name: "Ira Velvet Saree", price: 219999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-5.webp",
    colours: ["Plum","Black"], sizes: ["One size"],
    description: "Deep plum velvet meets a delicate gold border and a matching blouse.", newArrival: false, featured: false
  },
  {
    id: 27, name: "Zari Potli", price: 52999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-5.webp",
    colours: ["Emerald"], sizes: ["One size"],
    description: "A gathered evening bag with a beaded handle and tasseled drawstrings.", newArrival: false, featured: false
  },
  {
    id: 28, name: "Regent Leather Oxfords", price: 66999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-5.webp",
    colours: ["Black"], sizes: ["6","7","8","9","10","11"],
    description: "A classic lace-up profile with a polished toe cap.", newArrival: false, featured: false
  },
  {
    id: 29, name: "Ravi Kurta Set", price: 34999,
    category: "Kids", collection: "Little Royals", image: "images/kids-5.webp",
    colours: ["Gold","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A golden kurta with a short placket, paired with pale trousers.", newArrival: false, featured: false
  },
  {
    id: 30, name: "Roshni Sequin Saree", price: 249999,
    category: "Women", collection: "After Dark", image: "images/evening-5.webp",
    colours: ["Red","Black"], sizes: ["One size"],
    description: "A ruby drape that catches the light with every step.", newArrival: false, featured: false
  },
  {
    id: 31, name: "Gulab Floral Sherwani", price: 249999,
    category: "Men", collection: "The Wedding Edit", image: "images/men-6.webp",
    colours: ["Pink","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Fine floral detailing covers a rose ground, finished with a high collar.", newArrival: false, featured: false
  },
  {
    id: 32, name: "Saba Kurta Set", price: 89999,
    category: "Women", collection: "The Royal Edit", image: "images/women-6.webp",
    colours: ["Blue","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Powder blue trousers and a flowing dupatta complement a long embroidered kurta.", newArrival: false, featured: false
  },
  {
    id: 33, name: "Sultan Leather Briefcase", price: 119999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-6.webp",
    colours: ["Brown"], sizes: ["One size"],
    description: "A structured work bag with twin straps, a top handle and brass-toned hardware.", newArrival: false, featured: false
  },
  {
    id: 34, name: "Genda Bridal Juttis", price: 49999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-6.webp",
    colours: ["Red"], sizes: ["3","4","5","6","7","8"],
    description: "Fine gold embroidery covers a deep red base with a softly pointed toe.", newArrival: false, featured: false
  },
  {
    id: 35, name: "Leela Lehenga", price: 59999,
    category: "Kids", collection: "Little Royals", image: "images/kids-6.webp",
    colours: ["Lilac","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A lilac skirt with small flowers, a matching top and a light dupatta.", newArrival: false, featured: false
  },
  {
    id: 36, name: "Rohan Evening Kurta", price: 84999,
    category: "Men", collection: "After Dark", image: "images/evening-6.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "All-over tonal embroidery and a band collar on a dark evening kurta.", newArrival: false, featured: true
  },
  {
    id: 37, name: "Arman Dinner Suit", price: 169999,
    category: "Men", collection: "The Royal Edit", image: "images/men-7.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A satin lapel and single button draw a clean line across a crisp white shirt.", newArrival: false, featured: false
  },
  {
    id: 38, name: "Maharani Bridal Lehenga", price: 1499999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-7.webp",
    colours: ["Red","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An elaborate bridal set with layered botanical borders, a full skirt and a red veil.", newArrival: false, featured: false
  },
  {
    id: 39, name: "Panna Pendant", price: 389999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-7.webp",
    colours: ["Emerald"], sizes: ["One size"],
    description: "A vivid green centrepiece framed by a halo of pale stones.", newArrival: false, featured: false
  },
  {
    id: 40, name: "Marina Suede Moccasins", price: 48999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-7.webp",
    colours: ["Navy"], sizes: ["6","7","8","9","10","11"],
    description: "Deep blue slip-ons finished with visible pale stitching.", newArrival: false, featured: false
  },
  {
    id: 41, name: "Raj Junior Tuxedo", price: 51999,
    category: "Kids", collection: "Little Royals", image: "images/kids-7.webp",
    colours: ["Black","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A miniature dinner suit with satin lapels and a bow tie.", newArrival: false, featured: false
  },
  {
    id: 42, name: "Taara Beaded Gown", price: 469999,
    category: "Women", collection: "After Dark", image: "images/evening-7.webp",
    colours: ["Silver","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Silver beading fans out from the waist of this fitted gown.", newArrival: false, featured: false
  },
  {
    id: 43, name: "Rahat Embroidered Kurta", price: 79999,
    category: "Men", collection: "The Royal Edit", image: "images/men-8.webp",
    colours: ["Brown","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A scattered gold motif along the collar and shoulders complements deep cocoa tones.", newArrival: false, featured: false
  },
  {
    id: 44, name: "Raat Draped Gown", price: 219999,
    category: "Women", collection: "The Royal Edit", image: "images/women-8.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Soft folds cascade from a sculpted bodice into a floor-length evening skirt.", newArrival: false, featured: false
  },
  {
    id: 45, name: "Baagh Silk Scarf", price: 45999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-8.webp",
    colours: ["Black"], sizes: ["One size"],
    description: "Gold botanical motifs and a detailed border on a dark silk ground.", newArrival: false, featured: false
  },
  {
    id: 46, name: "Ana Embellished Pumps", price: 79999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-8.webp",
    colours: ["Ivory"], sizes: ["3","4","5","6","7","8"],
    description: "A pointed evening heel with pale embroidered embellishments.", newArrival: false, featured: false
  },
  {
    id: 47, name: "Asha Festive Dress", price: 68999,
    category: "Kids", collection: "Little Royals", image: "images/kids-8.webp",
    colours: ["Ivory","Blush"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A layered festive dress with a soft gold border and delicate sleeves.", newArrival: false, featured: false
  },
  {
    id: 48, name: "Neil Tuxedo", price: 169999,
    category: "Men", collection: "After Dark", image: "images/evening-8.webp",
    colours: ["Navy","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A midnight blue dinner jacket with a lustrous shawl collar.", newArrival: false, featured: false
  },
  {
    id: 49, name: "Sheesh Brocade Sherwani", price: 349999,
    category: "Men", collection: "The Wedding Edit", image: "images/men-9.webp",
    colours: ["Gold","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An all-over brocade motif gives this wedding coat a sculpted profile.", newArrival: false, featured: false
  },
  {
    id: 50, name: "Meera Banarasi Saree", price: 169999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-9.webp",
    colours: ["Green","Black"], sizes: ["One size"],
    description: "Gold motifs run through a deep green drape with a broad woven border.", newArrival: false, featured: false
  },
  {
    id: 51, name: "Ruby Garden Bangles", price: 299999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-9.webp",
    colours: ["Red"], sizes: ["One size"],
    description: "A matched pair with floral edges and rows of deep red stones.", newArrival: false, featured: false
  },
  {
    id: 52, name: "Dune Leather Sandals", price: 31999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-9.webp",
    colours: ["Tan"], sizes: ["6","7","8","9","10","11"],
    description: "Decorative cutwork runs along broad tan straps.", newArrival: false, featured: false
  },
  {
    id: 53, name: "Dev Waistcoat Set", price: 39999,
    category: "Kids", collection: "Little Royals", image: "images/kids-9.webp",
    colours: ["Blue","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A powder blue waistcoat over a white kurta and matching trousers.", newArrival: false, featured: false
  },
  {
    id: 54, name: "Mehr Lace Kaftan", price: 114999,
    category: "Women", collection: "After Dark", image: "images/evening-9.webp",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Fluid sleeves and delicate floral lace on a soft ivory ground.", newArrival: false, featured: false
  },
  {
    id: 55, name: "Veer Evening Shirt", price: 39999,
    category: "Men", collection: "The Royal Edit", image: "images/men-10.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Tonal embroidery sweeps across an open collar and relaxed sleeves.", newArrival: false, featured: false
  },
  {
    id: 56, name: "Tara Pearl Lehenga", price: 549999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-10.webp",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Pearl-toned embroidery forms a lattice of flowers across a full skirt.", newArrival: false, featured: false
  },
  {
    id: 57, name: "Moti Frame Clutch", price: 76999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-10.webp",
    colours: ["Ivory"], sizes: ["One size"],
    description: "A small ivory evening clutch with gold sprigs and a top clasp.", newArrival: false, featured: false
  },
  {
    id: 58, name: "Bagh Garden Juttis", price: 41999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-10.webp",
    colours: ["Emerald"], sizes: ["3","4","5","6","7","8"],
    description: "Gold floral vines cover a deep green flat.", newArrival: false, featured: false
  },
  {
    id: 59, name: "Kiran Lehenga", price: 55999,
    category: "Kids", collection: "Little Royals", image: "images/kids-10.webp",
    colours: ["Yellow","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "Silver-toned flowers pick up the light on a bright yellow skirt.", newArrival: false, featured: false
  },
  {
    id: 60, name: "Aakash Silk Kurta", price: 62999,
    category: "Men", collection: "After Dark", image: "images/evening-10.webp",
    colours: ["Blue","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A pale blue kurta with a broad embroidered placket and collar.", newArrival: false, featured: false
  },
  {
    id: 61, name: "Ayaan Kurta", price: 46999,
    category: "Men", collection: "The Royal Edit", image: "images/men-11.webp",
    colours: ["Sage","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Fine threadwork and a soft green weave for a daytime celebration.", newArrival: false, featured: false
  },
  {
    id: 62, name: "Sona Cocktail Dress", price: 149999,
    category: "Women", collection: "The Royal Edit", image: "images/women-11.webp",
    colours: ["Gold","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A shimmering fitted dress with trailing detail and a softly curved hem.", newArrival: false, featured: false
  },
  {
    id: 63, name: "Imperial Buckle Belt", price: 51999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-11.webp",
    colours: ["Black"], sizes: ["30","32","34","36","38"],
    description: "A textured black strap with a carved gold-tone buckle.", newArrival: false, featured: false
  },
  {
    id: 64, name: "Windsor Leather Brogues", price: 72999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-11.webp",
    colours: ["Burgundy"], sizes: ["6","7","8","9","10","11"],
    description: "Perforated wingtip details trace the toe of a polished lace-up.", newArrival: false, featured: false
  },
  {
    id: 65, name: "Shaan Sherwani", price: 62999,
    category: "Kids", collection: "Little Royals", image: "images/kids-11.webp",
    colours: ["Burgundy","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A festive coat with a neat button front and pale trousers.", newArrival: false, featured: false
  },
  {
    id: 66, name: "Nargis Anarkali", price: 229999,
    category: "Women", collection: "After Dark", image: "images/evening-11.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Bold gold botanical embroidery frames the waist and sleeve of a long dress.", newArrival: false, featured: false
  },
  {
    id: 67, name: "Samar Double-Breasted Jacket", price: 149999,
    category: "Men", collection: "The Royal Edit", image: "images/men-12.webp",
    colours: ["Ivory","Blush"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A wide lapel and warm metallic buttons frame a soft, double-breasted jacket.", newArrival: false, featured: false
  },
  {
    id: 68, name: "Rooh Silk Saree", price: 179999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-12.webp",
    colours: ["Pink","Black"], sizes: ["One size"],
    description: "A rose silk drape with a wide border that reflects a warm golden sheen.", newArrival: false, featured: false
  },
  {
    id: 69, name: "Amber Sunglasses", price: 43999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-12.webp",
    colours: ["Brown"], sizes: ["One size"],
    description: "A warm tortoiseshell frame paired with dark rounded lenses.", newArrival: false, featured: false
  },
  {
    id: 70, name: "Noir Slingbacks", price: 76999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-12.webp",
    colours: ["Black"], sizes: ["3","4","5","6","7","8"],
    description: "A gold embellishment at the toe and a slim strap at the heel.", newArrival: false, featured: false
  },
  {
    id: 71, name: "Nisha Party Dress", price: 44999,
    category: "Kids", collection: "Little Royals", image: "images/kids-12.webp",
    colours: ["Navy","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A sheer overlay with gold sprigs and a broad embroidered border.", newArrival: false, featured: false
  },
  {
    id: 72, name: "Rang Waistcoat Set", price: 95999,
    category: "Men", collection: "After Dark", image: "images/evening-12.webp",
    colours: ["Red","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A vivid brocade waistcoat with a pale long-sleeved kurta.", newArrival: false, featured: false
  },
  {
    id: 73, name: "Agni Kurta", price: 44999,
    category: "Men", collection: "The Royal Edit", image: "images/men-13.webp",
    colours: ["Rust","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A narrow embroidered placket brings a little shine to a warm terracotta weave.", newArrival: false, featured: false
  },
  {
    id: 74, name: "Saira Gold Border Saree", price: 259999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-13.webp",
    colours: ["Black","Ivory"], sizes: ["One size"],
    description: "A black drape with gold sprigs and an ornate, scalloped border.", newArrival: false, featured: false
  },
  {
    id: 75, name: "Sandstone Leather Tote", price: 98999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-13.webp",
    colours: ["Tan"], sizes: ["One size"],
    description: "Tall handles and clean seams give this everyday tote its shape.", newArrival: false, featured: false
  },
  {
    id: 76, name: "Darbar Wedding Mojaris", price: 51999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-13.webp",
    colours: ["Ivory"], sizes: ["6","7","8","9","10","11"],
    description: "Warm ivory brocade and curled toes for a wedding sherwani.", newArrival: false, featured: false
  },
  {
    id: 77, name: "Basant Kurta", price: 29999,
    category: "Kids", collection: "Little Royals", image: "images/kids-13.webp",
    colours: ["Sage","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A pale green kurta with a stitched placket and ivory trousers.", newArrival: false, featured: false
  },
  {
    id: 78, name: "Indigo Sequin Saree", price: 239999,
    category: "Women", collection: "After Dark", image: "images/evening-13.webp",
    colours: ["Navy","Ivory"], sizes: ["One size"],
    description: "Midnight blue sequins and a narrow silver border follow a sweeping drape.", newArrival: false, featured: false
  },
  {
    id: 79, name: "Kabir Nehru Set", price: 72999,
    category: "Men", collection: "The Royal Edit", image: "images/men-14.webp",
    colours: ["Navy","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An ink blue waistcoat with a folded pocket square sits over an ivory kurta.", newArrival: false, featured: false
  },
  {
    id: 80, name: "Sitara Kurta Set", price: 84999,
    category: "Women", collection: "The Royal Edit", image: "images/women-14.webp",
    colours: ["Rust","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A straight kurta and softly tapered trousers edged with metallic thread.", newArrival: false, featured: false
  },
  {
    id: 81, name: "Darbar Cufflinks", price: 54999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-14.webp",
    colours: ["Gold"], sizes: ["One size"],
    description: "A pair of round cufflinks with an ornate floral face.", newArrival: false, featured: false
  },
  {
    id: 82, name: "Pankh Beaded Sandals", price: 35999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-14.webp",
    colours: ["Peach"], sizes: ["3","4","5","6","7","8"],
    description: "Decorated straps fan across a flat open sandal.", newArrival: false, featured: false
  },
  {
    id: 83, name: "Rani Festive Dress", price: 58999,
    category: "Kids", collection: "Little Royals", image: "images/kids-14.webp",
    colours: ["Red","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A bright red dress with gold flowers and a flared hem.", newArrival: false, featured: false
  },
  {
    id: 84, name: "Shahi Goldwork Sherwani", price: 389999,
    category: "Men", collection: "After Dark", image: "images/evening-14.webp",
    colours: ["Black","Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "An all-over pattern of gold vines and blossoms on a black wedding coat.", newArrival: false, featured: false
  },
  {
    id: 85, name: "Mehr Woven Bandhgala", price: 159999,
    category: "Men", collection: "The Royal Edit", image: "images/men-15.webp",
    colours: ["Charcoal","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A tone-on-tone floral pattern runs across a close-fitting jacket.", newArrival: false, featured: false
  },
  {
    id: 86, name: "Falak Floral Lehenga", price: 385999,
    category: "Women", collection: "The Wedding Edit", image: "images/women-15.webp",
    colours: ["Lilac","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A sheer dupatta and pale metallic florals soften a lilac skirt.", newArrival: false, featured: false
  },
  {
    id: 87, name: "Amara Saddle Bag", price: 115999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-15.webp",
    colours: ["Red"], sizes: ["One size"],
    description: "Rounded red leather with a slim top handle and gold closure.", newArrival: false, featured: false
  },
  {
    id: 88, name: "Aravali Chelsea Boots", price: 88999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-15.webp",
    colours: ["Brown"], sizes: ["6","7","8","9","10","11"],
    description: "Soft brown suede and elastic side panels rise just above the ankle.", newArrival: false, featured: false
  },
  {
    id: 89, name: "Aman Waistcoat Set", price: 42999,
    category: "Kids", collection: "Little Royals", image: "images/kids-15.webp",
    colours: ["Peach","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A floral waistcoat and a soft cream kurta for daytime occasions.", newArrival: false, featured: false
  },
  {
    id: 90, name: "Aarohi Palazzo Set", price: 149999,
    category: "Women", collection: "After Dark", image: "images/evening-15.webp",
    colours: ["Peach","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Peach embroidery and a sheer wrap paired with wide trousers.", newArrival: false, featured: false
  },
  {
    id: 91, name: "Suraj Brocade Kurta", price: 65999,
    category: "Men", collection: "The Royal Edit", image: "images/men-16.webp",
    colours: ["Ochre","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Golden thread draws a pattern of small flowers against a turmeric ground.", newArrival: false, featured: false
  },
  {
    id: 92, name: "Anaya Satin Gown", price: 189999,
    category: "Women", collection: "The Royal Edit", image: "images/women-16.webp",
    colours: ["Red","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "A gathered waist and softly curved neckline shape a fluid satin gown.", newArrival: false, featured: false
  },
  {
    id: 93, name: "Maharani Choker", price: 1299999,
    category: "Accessories", collection: "Finishing Touches", image: "images/accessories-16.webp",
    colours: ["Emerald"], sizes: ["One size"],
    description: "A wide bridal collar set with green centre stones and hanging drops.", newArrival: false, featured: false
  },
  {
    id: 94, name: "Sitara Crystal Heels", price: 95999,
    category: "Footwear", collection: "Finishing Touches", image: "images/shoes-16.webp",
    colours: ["Silver"], sizes: ["3","4","5","6","7","8"],
    description: "A crystal finish and slim heel frame a pointed toe.", newArrival: false, featured: false
  },
  {
    id: 95, name: "Dia Celebration Gown", price: 63999,
    category: "Kids", collection: "Little Royals", image: "images/kids-16.webp",
    colours: ["Blue","Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A long pale blue dress with a full skirt and fine gold detail.", newArrival: false, featured: false
  },
  {
    id: 96, name: "Zain Wool Blazer", price: 135999,
    category: "Men", collection: "After Dark", image: "images/evening-16.webp",
    colours: ["Brown","Black"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Dark buttons and broad lapels bring structure to a warm brown jacket.", newArrival: false, featured: false
  },
  {
    id: 97, name: "Aarav Palace Sherwani", price: 289999,
    category: "Men", collection: "The Wedding Edit", image: "images/category-1.webp",
    colours: ["Ivory"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Light catches the textured thread of a high-collared ivory wedding coat.", newArrival: false, featured: false
  },
  {
    id: 98, name: "Jodhpur Bridal Lehenga", price: 899999,
    category: "Women", collection: "The Wedding Edit", image: "images/category-2.webp",
    colours: ["Burgundy"], sizes: ["XS","S","M","L","XL","XXL"],
    description: "Deep wine velvet with an ornate border, paired with a matching veil.", newArrival: false, featured: false
  },
  {
    id: 99, name: "Utsav Sibling Set", price: 117999,
    category: "Kids", collection: "Little Royals", image: "images/category-3.webp",
    colours: ["Ivory"], sizes: ["5–6","7–8","9–10","11–12"],
    description: "A coordinated pair of festive looks in blush and ivory. Confirm both sizes with our stylist.", newArrival: false, featured: false
  },
  {
    id: 100, name: "Raja Tassel Loafers", price: 74999,
    category: "Footwear", collection: "Finishing Touches", image: "images/category-4.webp",
    colours: ["Brown"], sizes: ["3","4","5","6","7","8"],
    description: "A hand-finished look with double leather tassels and a low stacked heel.", newArrival: false, featured: false
  },
  {
    id: 101, name: "Rani Quilted Bag", price: 159999,
    category: "Accessories", collection: "Finishing Touches", image: "images/category-5.webp",
    colours: ["Black"], sizes: ["One size"],
    description: "A quilted top-handle bag with a broad gold clasp and curved flap.", newArrival: false, featured: false
  },
  {
    id: 102, name: "Bel Embroidered Stole", price: 98999,
    category: "Accessories", collection: "Finishing Touches", image: "images/category-6.webp",
    colours: ["Black"], sizes: ["One size"],
    description: "Gold vines and embroidered blossoms wind along a black silk border.", newArrival: false, featured: false
  },
];
