import { Genre, Movie, Track } from '../types/music';

export const BW_HERO_CINEMA = '/src/assets/images/bw_hero_cinema_1798337136506.jpg';
const POSTER_MYTHIC = '/src/assets/images/bw_poster_mythic_1798337135334.jpg';
const POSTER_RETRO = '/src/assets/images/bw_poster_retro_1798337137629.jpg';
const POSTER_NOIR = '/src/assets/images/bw_poster_noir_1798337137558.jpg';
const POSTER_CELEBRATION = '/src/assets/images/bw_poster_celebration_1798337137967.jpg';
const POSTER_HORIZON = '/src/assets/images/bw_poster_horizon_1798337140086.jpg';

interface RawSong {
  title: string;
  singers: string;
  artistId: string;
  genre: Genre;
  durationSec: number;
  plays: number;
  likes: number;
  trending?: boolean;
  searchTerm?: string;
}

interface RawMovie {
  id: string;
  title: string;
  director: string;
  composer: string;
  genreLabel: string;
  tagline: string;
  posterImage?: string;
  posterScale?: number;
  posterMotif: Movie['posterMotif'];
  songs: RawSong[];
}

// Preserves ALL 18 Bollywood 2022 movies & EVERY song from the original HTML + additional major 2022 releases
const RAW_BOLLYWOOD_2022: RawMovie[] = [
  {
    id: 'mov-brahmastra',
    title: 'Brahmastra',
    director: 'Ayan Mukerji',
    composer: 'Pritam',
    genreLabel: 'Fantasy · Romance',
    tagline: 'Part One: Shiva — timeless love and mythic fire.',
    posterImage: POSTER_MYTHIC,
    posterScale: 1.16,
    posterMotif: 'arch',
    songs: [
      { title: 'Kesariya', singers: 'Arijit Singh', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 268, plays: 52000000, likes: 3800000, trending: true, searchTerm: 'Kesariya Brahmastra Arijit Singh' },
      { title: 'Deva Deva', singers: 'Arijit Singh, Jonita Gandhi', artistId: 'arijit-singh', genre: 'Devotional', durationSec: 279, plays: 31000000, likes: 2200000, trending: true, searchTerm: 'Deva Deva Brahmastra Arijit' },
      { title: 'Dance Ka Bhoot', singers: 'Arijit Singh', artistId: 'arijit-singh', genre: 'Party', durationSec: 245, plays: 19400000, likes: 1350000, searchTerm: 'Dance Ka Bhoot Brahmastra' },
      { title: 'Rasiya', singers: 'Tushar Joshi, Shreya Ghoshal', artistId: 'shreya-ghoshal', genre: 'Romantic', durationSec: 266, plays: 24800000, likes: 1850000, searchTerm: 'Rasiya Brahmastra Shreya Ghoshal' },
    ],
  },
  {
    id: 'mov-bhool-bhulaiyaa-2',
    title: 'Bhool Bhulaiyaa 2',
    director: 'Anees Bazmee',
    composer: 'Pritam, Tanishk Bagchi',
    genreLabel: 'Horror · Comedy',
    tagline: 'Chilling corridors and high-energy dance anthems.',
    posterImage: POSTER_CELEBRATION,
    posterMotif: 'waves',
    songs: [
      { title: 'Bhool Bhulaiyaa 2 Title Track', singers: 'Neeraj Shridhar, Bob, Mellow D', artistId: 'badshah', genre: 'Party', durationSec: 211, plays: 28900000, likes: 1980000, trending: true, searchTerm: 'Bhool Bhulaiyaa 2 Title Track Neeraj Shridhar' },
      { title: 'Hum Nashe Mein Toh Nahin', singers: 'Arijit Singh, Tulsi Kumar', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 238, plays: 21600000, likes: 1520000, searchTerm: 'Hum Nashe Mein Toh Nahin Bhool Bhulaiyaa 2' },
      { title: 'De Taali', singers: 'Yo Yo Honey Singh, Armaan Malik', artistId: 'honey-singh', genre: 'Party', durationSec: 210, plays: 17300000, likes: 1180000, searchTerm: 'De Taali Bhool Bhulaiyaa 2 Honey Singh' },
    ],
  },
  {
    id: 'mov-gangubai',
    title: 'Gangubai Kathiawadi',
    director: 'Sanjay Leela Bhansali',
    composer: 'Sanjay Leela Bhansali',
    genreLabel: 'Drama · Period',
    tagline: 'Classic Mumbai grandeur scored in rich classical textures.',
    posterImage: POSTER_RETRO,
    posterMotif: 'arch',
    songs: [
      { title: 'Dholida', singers: 'Janhvi Shrimankar, Shail Hada', artistId: 'shreya-ghoshal', genre: 'Party', durationSec: 179, plays: 26400000, likes: 1840000, trending: true, searchTerm: 'Dholida Gangubai Kathiawadi' },
      { title: 'Jab Saiyaan', singers: 'Shreya Ghoshal', artistId: 'shreya-ghoshal', genre: 'Classical', durationSec: 247, plays: 22300000, likes: 1710000, searchTerm: 'Jab Saiyaan Gangubai Shreya Ghoshal' },
      { title: 'Meri Jaan', singers: 'Neeti Mohan', artistId: 'shreya-ghoshal', genre: 'Romantic', durationSec: 238, plays: 27900000, likes: 2040000, trending: true, searchTerm: 'Meri Jaan Gangubai Neeti Mohan' },
      { title: 'Shikayat', singers: 'Archana Gore', artistId: 'shreya-ghoshal', genre: 'Classical', durationSec: 249, plays: 12100000, likes: 890000, searchTerm: 'Shikayat Gangubai Kathiawadi' },
    ],
  },
  {
    id: 'mov-laal-singh-chaddha',
    title: 'Laal Singh Chaddha',
    director: 'Advait Chandan',
    composer: 'Pritam',
    genreLabel: 'Drama · Journey',
    tagline: 'A poetic road across India scored with tender warmth.',
    posterImage: POSTER_HORIZON,
    posterMotif: 'horizon',
    songs: [
      { title: 'Kahani', singers: 'Mohan Kannan', artistId: 'arijit-singh', genre: 'Lo-Fi', durationSec: 207, plays: 16200000, likes: 1140000, searchTerm: 'Kahani Laal Singh Chaddha Mohan Kannan' },
      { title: 'Main Ki Karaan?', singers: 'Sonu Nigam, Romy', artistId: 'jubin-nautiyal', genre: 'Romantic', durationSec: 254, plays: 18800000, likes: 1320000, searchTerm: 'Main Ki Karaan Laal Singh Chaddha Sonu Nigam' },
      { title: 'Phir Na Aisi Raat Aayegi', singers: 'Arijit Singh', artistId: 'arijit-singh', genre: 'Sad', durationSec: 283, plays: 23500000, likes: 1790000, searchTerm: 'Phir Na Aisi Raat Aayegi Laal Singh Chaddha' },
      { title: 'Tere Hawaale', singers: 'Arijit Singh, Shilpa Rao', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 346, plays: 39400000, likes: 2980000, trending: true, searchTerm: 'Tere Hawaale Laal Singh Chaddha Arijit Singh' },
    ],
  },
  {
    id: 'mov-jugjugg-jeeyo',
    title: 'JugJugg Jeeyo',
    director: 'Raj Mehta',
    composer: 'Tanishk Bagchi, Kanishk Seth',
    genreLabel: 'Family · Pop',
    tagline: 'Punjabi wedding beats and dreamy modern remixes.',
    posterMotif: 'prism',
    songs: [
      { title: 'The Punjaabban Song', singers: 'Gippy Grewal, Zahrah S Khan', artistId: 'diljit-dosanjh', genre: 'Party', durationSec: 229, plays: 33200000, likes: 2240000, trending: true, searchTerm: 'The Punjaabban Song JugJugg Jeeyo' },
      { title: 'Nain Ta Heere', singers: 'Guru Randhawa, Asees Kaur', artistId: 'diljit-dosanjh', genre: 'Romantic', durationSec: 174, plays: 17800000, likes: 1210000, searchTerm: 'Nain Ta Heere JugJugg Jeeyo' },
      { title: 'Rangisari', singers: 'Kanishk Seth, Kavita Seth', artistId: 'shreya-ghoshal', genre: 'Lo-Fi', durationSec: 223, plays: 41600000, likes: 3120000, trending: true, searchTerm: 'Rangisari Kanishk Seth Kavita Seth' },
      { title: 'Nach Punjaban', singers: 'Abrar-ul-Haq', artistId: 'diljit-dosanjh', genre: 'Party', durationSec: 228, plays: 19200000, likes: 1340000, searchTerm: 'Nach Punjaban JugJugg Jeeyo' },
    ],
  },
  {
    id: 'mov-bhediya',
    title: 'Bhediya',
    director: 'Amar Kaushik',
    composer: 'Sachin–Jigar',
    genreLabel: 'Supernatural · Comedy',
    tagline: 'Forest moonlight, iconic romance, and electric dance hooks.',
    posterImage: POSTER_NOIR,
    posterMotif: 'horizon',
    songs: [
      { title: 'Apna Bana Le', singers: 'Arijit Singh', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 261, plays: 48700000, likes: 3650000, trending: true, searchTerm: 'Apna Bana Le Bhediya Arijit Singh' },
      { title: 'Thumkeshwari', singers: 'Rashmeet Kaur, Ash King, Sachin–Jigar', artistId: 'badshah', genre: 'Party', durationSec: 196, plays: 24300000, likes: 1620000, searchTerm: 'Thumkeshwari Bhediya' },
      { title: 'Baaki Sab Theek', singers: 'Amitabh Bhattacharya, Sachin–Jigar', artistId: 'jubin-nautiyal', genre: 'Pop', durationSec: 199, plays: 8900000, likes: 540000, searchTerm: 'Baaki Sab Theek Bhediya' },
    ],
  },
  {
    id: 'mov-ek-villain-returns',
    title: 'Ek Villain Returns',
    director: 'Mohit Suri',
    composer: 'Ankit Tiwari, Kaushik–Guddu',
    genreLabel: 'Thriller · Romance',
    tagline: 'Dark rain-soaked melodies and heartbreak anthems.',
    posterMotif: 'noir',
    songs: [
      { title: 'Galliyan Returns', singers: 'Ankit Tiwari', artistId: 'jubin-nautiyal', genre: 'Sad', durationSec: 350, plays: 25600000, likes: 1910000, searchTerm: 'Galliyan Returns Ek Villain Returns Ankit Tiwari' },
      { title: 'Dil', singers: 'Raghav Chaitanya', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 309, plays: 20400000, likes: 1520000, searchTerm: 'Dil Ek Villain Returns Raghav Chaitanya' },
      { title: 'Shaamat', singers: 'Ankit Tiwari, Tara Sutaria', artistId: 'jubin-nautiyal', genre: 'Rock', durationSec: 325, plays: 11800000, likes: 810000, searchTerm: 'Shaamat Ek Villain Returns' },
      { title: 'Naa Tere Bin', singers: 'Altamash Faridi', artistId: 'arijit-singh', genre: 'Sad', durationSec: 263, plays: 13200000, likes: 920000, searchTerm: 'Naa Tere Bin Ek Villain Returns' },
    ],
  },
  {
    id: 'mov-shamshera',
    title: 'Shamshera',
    director: 'Karan Malhotra',
    composer: 'Mithoon',
    genreLabel: 'Period · Action',
    tagline: 'Sweeping desert ballads and thunderous orchestral pride.',
    posterMotif: 'arch',
    songs: [
      { title: 'Fitoor', singers: 'Arijit Singh, Neeti Mohan', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 308, plays: 27400000, likes: 2150000, trending: true, searchTerm: 'Fitoor Shamshera Arijit Singh' },
      { title: 'Ji Huzoor', singers: 'Aditya Narayan, Shadab Faridi', artistId: 'badshah', genre: 'Party', durationSec: 243, plays: 14600000, likes: 980000, searchTerm: 'Ji Huzoor Shamshera' },
      { title: 'Kaale Naina', singers: 'Shadab Faridi, Neeti Mohan', artistId: 'shreya-ghoshal', genre: 'Classical', durationSec: 219, plays: 9400000, likes: 620000, searchTerm: 'Kaale Naina Shamshera' },
    ],
  },
  {
    id: 'mov-phone-bhoot',
    title: 'Phone Bhoot',
    director: 'Gurmmeet Singh',
    composer: 'Tanishk Bagchi, Roy',
    genreLabel: 'Comedy · Horror',
    tagline: 'Breezy pop hooks and playful retro remixes.',
    posterMotif: 'vinyl',
    songs: [
      { title: 'Kinna Sona', singers: 'Zahrah S Khan, Tanishk Bagchi', artistId: 'ap-dhillon', genre: 'Pop', durationSec: 171, plays: 15900000, likes: 1090000, searchTerm: 'Kinna Sona Phone Bhoot' },
      { title: 'Jaam', singers: 'Romy, Sakshi Holkar', artistId: 'badshah', genre: 'Party', durationSec: 184, plays: 8700000, likes: 560000, searchTerm: 'Jaam Phone Bhoot' },
      { title: 'Phone Bhoot Theme', singers: 'Baba Sehgal', artistId: 'honey-singh', genre: 'EDM', durationSec: 162, plays: 7400000, likes: 480000, searchTerm: 'Phone Bhoot Theme Baba Sehgal' },
    ],
  },
  {
    id: 'mov-vikram-vedha',
    title: 'Vikram Vedha',
    director: 'Pushkar–Gayathri',
    composer: 'Vishal–Shekhar, Sam C. S.',
    genreLabel: 'Neo-Noir · Action',
    tagline: 'Raw brass swagger and intense thriller scoring.',
    posterMotif: 'noir',
    songs: [
      { title: 'Alcoholia', singers: 'Vishal Dadlani, Shekhar Ravjiani, Snigdhajit', artistId: 'badshah', genre: 'Party', durationSec: 217, plays: 19600000, likes: 1380000, searchTerm: 'Alcoholia Vikram Vedha' },
      { title: 'Bande', singers: 'Sivam', artistId: 'sidhu-moose-wala', genre: 'Rock', durationSec: 184, plays: 16200000, likes: 1180000, searchTerm: 'Bande Vikram Vedha' },
      { title: 'Oo Saahiba', singers: 'Mame Khan, Priya Saraiya', artistId: 'shreya-ghoshal', genre: 'Romantic', durationSec: 221, plays: 10100000, likes: 710000, searchTerm: 'Oo Saahiba Vikram Vedha' },
    ],
  },
  {
    id: 'mov-drishyam-2',
    title: 'Drishyam 2',
    director: 'Abhishek Pathak',
    composer: 'Devi Sri Prasad',
    genreLabel: 'Mystery · Thriller',
    tagline: 'Quiet suspense paired with soulful family ballads.',
    posterMotif: 'noir',
    songs: [
      { title: 'Saath Hum Rahein', singers: 'Jubin Nautiyal', artistId: 'jubin-nautiyal', genre: 'Romantic', durationSec: 242, plays: 14900000, likes: 1080000, searchTerm: 'Saath Hum Rahein Drishyam 2 Jubin Nautiyal' },
      { title: 'Sahi Hai', singers: 'Vijay Prakash', artistId: 'badshah', genre: 'Pop', durationSec: 205, plays: 8300000, likes: 540000, searchTerm: 'Sahi Hai Drishyam 2' },
    ],
  },
  {
    id: 'mov-rocketry',
    title: 'Rocketry',
    director: 'R. Madhavan',
    composer: 'Sam C. S.',
    genreLabel: 'Biography · Drama',
    tagline: 'The Nambi Effect — stirring orchestral ambition.',
    posterMotif: 'horizon',
    songs: [
      { title: 'Shere Punjab', singers: 'Brijesh Shandilya, Sam C. S.', artistId: 'diljit-dosanjh', genre: 'Trending', durationSec: 218, plays: 6900000, likes: 490000, searchTerm: 'Shere Punjab Rocketry' },
      { title: 'Rangrez', singers: 'Sam C. S.', artistId: 'shreya-ghoshal', genre: 'Classical', durationSec: 234, plays: 7600000, likes: 530000, searchTerm: 'Rangrez Rocketry' },
    ],
  },
  {
    id: 'mov-an-action-hero',
    title: 'An Action Hero',
    director: 'Anirudh Iyer',
    composer: 'Tanishk Bagchi, Yohani',
    genreLabel: 'Action · Satire',
    tagline: 'Viral club rhythms and slick midnight remakes.',
    posterMotif: 'prism',
    songs: [
      { title: 'Jehda Nasha', singers: 'Amar Jalal, IP Singh, Yohani, Harjot Kaur', artistId: 'ap-dhillon', genre: 'Trending', durationSec: 220, plays: 31400000, likes: 2320000, trending: true, searchTerm: 'Jehda Nasha An Action Hero' },
      { title: 'Aap Jaisa Koi', singers: 'Zahrah S Khan, Altamash Faridi', artistId: 'badshah', genre: 'Party', durationSec: 203, plays: 18500000, likes: 1290000, searchTerm: 'Aap Jaisa Koi An Action Hero' },
    ],
  },
  {
    id: 'mov-freddy',
    title: 'Freddy',
    director: 'Shashanka Ghosh',
    composer: 'Pritam',
    genreLabel: 'Psychological · Thriller',
    tagline: 'Smooth nocturnal synths masking dark obsession.',
    posterMotif: 'noir',
    songs: [
      { title: 'Kaala Jaadu', singers: 'Arijit Singh, Nikhita Gandhi', artistId: 'arijit-singh', genre: 'Pop', durationSec: 206, plays: 19100000, likes: 1410000, searchTerm: 'Kaala Jaadu Freddy Arijit Singh' },
      { title: 'Tum Jo Milo', singers: 'Abhijeet Srivastava', artistId: 'jubin-nautiyal', genre: 'Romantic', durationSec: 228, plays: 11200000, likes: 790000, searchTerm: 'Tum Jo Milo Freddy' },
    ],
  },
  {
    id: 'mov-maja-ma',
    title: 'Maja Ma',
    director: 'Anand Tiwari',
    composer: 'Souumil–Siddharth',
    genreLabel: 'Family · Drama',
    tagline: 'Joyful garba rhythms and heartwarming modern melodies.',
    posterMotif: 'waves',
    songs: [
      { title: 'Boom Padi', singers: 'Shreya Ghoshal, Osman Mir', artistId: 'shreya-ghoshal', genre: 'Party', durationSec: 215, plays: 12700000, likes: 890000, searchTerm: 'Boom Padi Maja Ma Shreya Ghoshal' },
      { title: 'Ae Pagli', singers: 'Ash King, Prakriti Kakar', artistId: 'jubin-nautiyal', genre: 'Romantic', durationSec: 209, plays: 7800000, likes: 510000, searchTerm: 'Ae Pagli Maja Ma' },
    ],
  },
  {
    id: 'mov-qala',
    title: 'Qala',
    director: 'Anvita Dutt',
    composer: 'Amit Trivedi',
    genreLabel: 'Musical · Period',
    tagline: 'Exquisite silver-age vinyl elegance and tragic poetry.',
    posterMotif: 'vinyl',
    songs: [
      { title: 'Ghodey Pe Sawaar', singers: 'Sireesha Bhagavatula', artistId: 'shreya-ghoshal', genre: 'Classical', durationSec: 193, plays: 36800000, likes: 2940000, trending: true, searchTerm: 'Ghodey Pe Sawaar Qala Amit Trivedi' },
      { title: 'Shauq', singers: 'Swanand Kirkire, Shahid Mallya, Sireesha', artistId: 'arijit-singh', genre: 'Sad', durationSec: 266, plays: 17400000, likes: 1380000, searchTerm: 'Shauq Qala Amit Trivedi' },
      { title: 'Rubaiyaan', singers: 'Shahid Mallya', artistId: 'shreya-ghoshal', genre: 'Classical', durationSec: 251, plays: 11600000, likes: 880000, searchTerm: 'Rubaiyaan Qala Amit Trivedi' },
    ],
  },
  {
    id: 'mov-jersey',
    title: 'Jersey',
    director: 'Gowtam Tinnanuri',
    composer: 'Sachet–Parampara',
    genreLabel: 'Sports · Drama',
    tagline: 'Heartfelt comebacks scored with soaring guitars.',
    posterMotif: 'horizon',
    songs: [
      { title: 'Mehram', singers: 'Sachet Tandon', artistId: 'arijit-singh', genre: 'Sad', durationSec: 237, plays: 22900000, likes: 1740000, searchTerm: 'Mehram Jersey Sachet Tandon' },
      { title: 'Maitri', singers: 'Parampara Tandon', artistId: 'jubin-nautiyal', genre: 'Romantic', durationSec: 224, plays: 9400000, likes: 640000, searchTerm: 'Maiyya Mainu Jersey Sachet Parampara' },
      { title: 'Baliye Re', singers: 'Sachet Tandon, Stebin Ben, Parampara', artistId: 'jubin-nautiyal', genre: 'Romantic', durationSec: 232, plays: 13800000, likes: 970000, searchTerm: 'Baliye Re Jersey' },
    ],
  },
  {
    id: 'mov-badhaai-do',
    title: 'Badhaai Do',
    director: 'Harshavardhan Kulkarni',
    composer: 'Amit Trivedi, Tanishk Bagchi',
    genreLabel: 'Drama · Comedy',
    tagline: 'Warm, vibrant indie-pop warmth and celebration.',
    posterMotif: 'waves',
    songs: [
      { title: 'Atak Gaya', singers: 'Arijit Singh, Rupali Moghe', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 239, plays: 16500000, likes: 1210000, searchTerm: 'Atak Gaya Badhaai Do Arijit Singh' },
      { title: 'Hum Thay Seedhe Saadhe', singers: 'Abhay Jodhpurkar', artistId: 'jubin-nautiyal', genre: 'Lo-Fi', durationSec: 214, plays: 9200000, likes: 660000, searchTerm: 'Hum Thay Seedhe Saadhe Badhaai Do' },
    ],
  },
  // Additional major 2022 Bollywood soundtracks
  {
    id: 'mov-gehraiyaan',
    title: 'Gehraiyaan',
    director: 'Shakun Batra',
    composer: 'OAFF & Savera',
    genreLabel: 'Drama · Indie',
    tagline: 'Shimmering coastal electronic romance and late-night calm.',
    posterMotif: 'waves',
    songs: [
      { title: 'Doobey', singers: 'Lothika, OAFF, Savera', artistId: 'shreya-ghoshal', genre: 'Lo-Fi', durationSec: 218, plays: 29800000, likes: 2290000, trending: true, searchTerm: 'Doobey Gehraiyaan OAFF Savera' },
      { title: 'Gehraiyaan Title Track', singers: 'Lothika, OAFF, Savera', artistId: 'arijit-singh', genre: 'Sad', durationSec: 185, plays: 18200000, likes: 1380000, searchTerm: 'Gehraiyaan Title Track Lothika' },
      { title: 'Beqaaboo', singers: 'Savera, Shalmali Kholgade', artistId: 'shreya-ghoshal', genre: 'Pop', durationSec: 201, plays: 11400000, likes: 810000, searchTerm: 'Beqaaboo Gehraiyaan' },
    ],
  },
  {
    id: 'mov-rrr-hindi',
    title: 'RRR (Hindi)',
    director: 'S. S. Rajamouli',
    composer: 'M. M. Keeravani',
    genreLabel: 'Epic · Action',
    tagline: 'Oscar-winning rhythm and thunderous theatrical brotherhood.',
    posterMotif: 'prism',
    songs: [
      { title: 'Naacho Naacho', singers: 'Vishal Mishra, Rahul Sipligunj', artistId: 'badshah', genre: 'Party', durationSec: 215, plays: 46200000, likes: 3420000, trending: true, searchTerm: 'Naacho Naacho RRR Hindi' },
      { title: 'Dosti', singers: 'Amit Trivedi', artistId: 'arijit-singh', genre: 'Trending', durationSec: 342, plays: 21300000, likes: 1590000, searchTerm: 'Dosti RRR Hindi Amit Trivedi' },
    ],
  },
  {
    id: 'mov-kgf-2-hindi',
    title: 'KGF Chapter 2 (Hindi)',
    director: 'Prashanth Neel',
    composer: 'Ravi Basrur',
    genreLabel: 'Action · Drama',
    tagline: 'Monumental percussion and soaring emotional weight.',
    posterMotif: 'arch',
    songs: [
      { title: 'Toofan', singers: 'Sandesh Datta Naik, Ravi Basrur', artistId: 'sidhu-moose-wala', genre: 'Rock', durationSec: 214, plays: 31800000, likes: 2410000, searchTerm: 'Toofan KGF Chapter 2 Hindi' },
      { title: 'Falak Tu Garaj Tu', singers: 'Suchetha Basrur', artistId: 'shreya-ghoshal', genre: 'Devotional', durationSec: 171, plays: 23400000, likes: 1790000, searchTerm: 'Falak Tu Garaj Tu KGF 2 Hindi' },
      { title: 'Mehabooba', singers: 'Ananya Bhat', artistId: 'shreya-ghoshal', genre: 'Romantic', durationSec: 229, plays: 26700000, likes: 1980000, searchTerm: 'Mehabooba KGF 2 Hindi Ananya Bhat' },
    ],
  },
  {
    id: 'mov-darlings',
    title: 'Darlings',
    director: 'Jasmeet K. Reen',
    composer: 'Vishal Bhardwaj',
    genreLabel: 'Dark Comedy · Drama',
    tagline: 'Intimate Mumbai storytelling with poetic edge.',
    posterMotif: 'noir',
    songs: [
      { title: 'La Ilaaj', singers: 'Arijit Singh', artistId: 'arijit-singh', genre: 'Sad', durationSec: 227, plays: 15200000, likes: 1120000, searchTerm: 'La Ilaaj Darlings Arijit Singh' },
      { title: 'Plea to God', singers: 'Vishal Bhardwaj', artistId: 'jubin-nautiyal', genre: 'Lo-Fi', durationSec: 198, plays: 6800000, likes: 480000, searchTerm: 'Plea to God Darlings' },
    ],
  },
  {
    id: 'mov-cirkus',
    title: 'Cirkus',
    director: 'Rohit Shetty',
    composer: 'Lijo George–DJ Chetas, Devi Sri Prasad',
    genreLabel: 'Comedy · Retro',
    tagline: 'High-voltage stage numbers and throwback melodies.',
    posterMotif: 'prism',
    songs: [
      { title: 'Current Laga Re', singers: 'Nakash Aziz, Dhvani Bhanushali', artistId: 'badshah', genre: 'Party', durationSec: 192, plays: 19800000, likes: 1320000, searchTerm: 'Current Laga Re Cirkus' },
      { title: 'Sun Zara', singers: 'Papon, Shreya Ghoshal', artistId: 'shreya-ghoshal', genre: 'Romantic', durationSec: 236, plays: 11900000, likes: 860000, searchTerm: 'Sun Zara Cirkus Shreya Ghoshal' },
    ],
  },
  {
    id: 'mov-goodbye',
    title: 'Goodbye',
    director: 'Vikas Bahl',
    composer: 'Amit Trivedi',
    genreLabel: 'Family · Drama',
    tagline: 'Rishikesh serenity and heartfelt farewell warmth.',
    posterMotif: 'horizon',
    songs: [
      { title: 'Jaikal Mahakal', singers: 'Amit Trivedi, Suhas Sawant', artistId: 'jubin-nautiyal', genre: 'Devotional', durationSec: 263, plays: 14100000, likes: 1090000, searchTerm: 'Jaikal Mahakal Goodbye Amit Trivedi' },
      { title: 'The Hic Song', singers: 'Sharvi Yadav, Rupali Moghe', artistId: 'shreya-ghoshal', genre: 'Party', durationSec: 189, plays: 6200000, likes: 410000, searchTerm: 'The Hic Song Goodbye' },
    ],
  },
  {
    id: 'mov-uunchai',
    title: 'Uunchai',
    director: 'Sooraj Barjatya',
    composer: 'Amit Trivedi',
    genreLabel: 'Adventure · Drama',
    tagline: 'Everest friendship anthems soaring above the clouds.',
    posterMotif: 'horizon',
    songs: [
      { title: 'Keti Ko', singers: 'Nakash Aziz, Amit Trivedi', artistId: 'jubin-nautiyal', genre: 'Pop', durationSec: 232, plays: 9800000, likes: 710000, searchTerm: 'Keti Ko Uunchai Amit Trivedi' },
      { title: 'Arre Oh Re', singers: 'Abhay Jodhpurkar', artistId: 'arijit-singh', genre: 'Romantic', durationSec: 219, plays: 6400000, likes: 450000, searchTerm: 'Arre Oh Re Uunchai' },
    ],
  },
];

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const MOTIF_MAP: Record<Movie['posterMotif'], Track['coverMotif']> = {
  arch: 'orbits',
  vinyl: 'vinyl',
  noir: 'bars',
  waves: 'waves',
  prism: 'prism',
  horizon: 'horizon',
};

export const BOLLYWOOD_2022_MOVIES: Movie[] = RAW_BOLLYWOOD_2022.map((m, idx) => ({
  id: m.id,
  title: m.title,
  year: 2022,
  director: m.director,
  composer: m.composer,
  genreLabel: m.genreLabel,
  tagline: m.tagline,
  posterImage: m.posterImage,
  posterScale: m.posterScale,
  posterMotif: m.posterMotif,
  songIds: m.songs.map((s) => `b22-${m.id}-${slugify(s.title)}`),
  catalogIndex: String(idx + 1).padStart(2, '0'),
}));

export const BOLLYWOOD_2022_TRACKS: Track[] = RAW_BOLLYWOOD_2022.flatMap((m) =>
  m.songs.map((s) => ({
    id: `b22-${m.id}-${slugify(s.title)}`,
    title: s.title,
    artistId: s.artistId,
    artistName: s.singers,
    singers: s.singers,
    movieId: m.id,
    movieName: m.title,
    composer: m.composer,
    album: m.title,
    year: 2022,
    durationSec: s.durationSec,
    language: 'Bollywood',
    genre: s.genre,
    plays: s.plays,
    likes: s.likes,
    isTrending: s.trending,
    isNewRelease: false,
    isBollywood2022: true,
    coverImage: m.posterImage,
    coverPalette: ['#181818', '#525252', '#e5e5e5'] as [string, string, string],
    coverMotif: MOTIF_MAP[m.posterMotif],
    audioType: 'unavailable' as const,
    audioStatus: 'unavailable' as const,
    licenseLabel: 'Full-length stream unavailable',
    moodLine: `${m.title} (2022) · Music by ${m.composer}`,
    externalAttribution: 'Requires authorized license or local file',
  })),
);
