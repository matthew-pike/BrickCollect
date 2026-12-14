// Public settings for the BrickCollect website.
// The Supabase publishable key is designed to be public: the database's access rules
// decide what it can do (read shared data, and each person's own collection once signed in).
// Never put the Supabase secret key or BrickLink keys here; they belong in Netlify's environment variables.
window.BC_CONFIG = {
  supabaseUrl: 'https://gsvoqohfznlhmyhmnnca.supabase.co',
  supabaseKey: 'sb_publishable_gDOxpyIJ3kXLThLdOhWH3Q_XrLpNnE5',
  // Firebase web settings (public by design; Firestore rules protect the data). Used by backend-firebase.js after the move.
  firebase: {
    apiKey: 'AIzaSyChfx0G1V9x4cChemhLl3lP4H_qYI4A3Ow',
    authDomain: 'brickcollect-app.firebaseapp.com',
    projectId: 'brickcollect-app',
    storageBucket: 'brickcollect-app.firebasestorage.app',
    messagingSenderId: '689224539006',
    appId: '1:689224539006:web:1c5556e5bf1b77622ab12f',
  },
  // Google AdSense. Ads stay off until client is your publisher ID ('ca-pub-1234567890123456').
  // slots: ad unit IDs from AdSense (Ads → By ad unit → Display ads), list: the ad under the collection list; set: the ad on each set page (above Similar sets).
  // personalised: leave false (non-personalised ads, no ad cookies, safer with younger collectors).
  // No ads are ever shown in Europe, the UK or Switzerland (see ads.js).
  adsense: { client: 'ca-pub-6431597134541206', slots: { list: '', set: '' }, personalised: false },
  // Social sign-in buttons, in this order. Add a provider here only after it's switched on in
  // Supabase (Authentication → Sign In / Providers). Options: google, discord, facebook, apple, twitter, github, azure.
  socialSignIn: ['google'],
  // "Buy" buttons. {num} is the set number (75192 for LEGO 75192-1), {name} the set name,
  // {lego} LEGO.com's store for the visitor's price location (en-au, en-us, en-gb…). name = shown on the Wanted list ("Buy at …").
  // Swap in your affiliate links when you have them; a brand with no url shows no Buy button.
  buyLinks: {
    LEGO:       { label: 'LE', name: 'LEGO', title: 'Find it on LEGO.com', url: 'https://www.lego.com/{lego}/product/{num}' },
    // product: exact product page ({path} is the set's store address, saved nightly). url: search page when the address isn't known yet.
    LumiBricks: { label: 'LU', name: 'LumiBricks', title: 'Buy at LumiBricks', product: 'https://www.lumibricks.com{path}?ref=brickcollect', url: 'https://www.lumibricks.com/search?q={num}&ref=brickcollect' },
    Pantasy:    { label: 'PA', name: 'Pantasy', title: 'Buy at Pantasy',    product: 'https://pantasy.com{path}?ref=fsolyowf',          url: 'https://pantasy.com/search?q={num}&ref=fsolyowf' },
    // No affiliate codes yet: add ?ref=… (or the brand's own parameter) to both addresses when you join their programme.
    CaDA:         { label: 'CA', name: 'CaDA', title: 'Buy at CaDA',       product: 'https://decadastore.com{path}?ref=982761',  url: 'https://decadastore.com/search?q={num}&ref=982761' },
    // JMBricklayer: through Awin (advertiser 115072, our publisher ID 3178294). wrap = affiliate link around the store address ({url});
    // click refs: {src} where the click came from (app or set-page), {num} set number, {region} the visitor's price location.
    JMBricklayer: { label: 'JM', name: 'JMBricklayer', title: 'Buy at JMBricklayer', product: 'https://www.jmbricklayer.com{path}', url: 'https://www.jmbricklayer.com/search?q={num}', wrap: 'https://www.awin1.com/cread.php?awinmid=115072&awinaffid=3178294&clickref={src}&clickref2={num}&clickref3={region}&ued={url}' },
    'Mould King': { label: 'MK', name: 'Mould King', title: 'Buy at Mould King', product: 'https://mouldkingcorp.com{path}?ref=brickcollect', url: 'https://mouldkingcorp.com/search?q={num}&ref=brickcollect' },
    Brickcraft:   { label: 'BR', name: 'Brickcraft', title: 'Buy at Brickcraft', product: 'https://shopbrickcraft.com{path}', url: 'https://shopbrickcraft.com/search?q={num}' },
    // Reobrix's store (UeeShop) has no search address we can link to, so sets without a product page go to the full product list.
    Reobrix:      { label: 'RX', name: 'Reobrix', title: 'Buy at Reobrix', product: 'https://reobrix.com{path}', url: 'https://reobrix.com/products/' },
    // Barweer: affiliate code DIST=QUJBHls= (URL-encoded as %3D).
    Barweer:      { label: 'BW', name: 'Barweer', title: 'Buy at Barweer', product: 'https://www.barweer.com{path}?DIST=QUJBHls%3D', url: 'https://www.barweer.com/search?q={num}&DIST=QUJBHls%3D' },
    // Mattel Brick Shop: the US Mattel store. No affiliate code yet.
    'Mattel Brick Shop': { label: 'MB', name: 'Mattel Brick Shop', title: 'Buy at Mattel', product: 'https://shop.mattel.com{path}', url: 'https://shop.mattel.com/search?q={num}' },
  },
};
