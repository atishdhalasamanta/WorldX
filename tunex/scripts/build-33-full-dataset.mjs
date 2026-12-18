import fs from 'fs';

// Target 33 artists data specification
const rawArtists = [
  {
    name: "Aditya G Nair",
    bio: "Aditya G Nair is an Indian devotional and spiritual singer and child prodigy, recognized for his soulful renditions of traditional hymns, Sanskrit stotras, and devotional singles including 'Shree Ganpati Atharvashirsha' and 'Bal Varkari'.",
    country: "India",
    genres: ["Devotional", "Spiritual", "Traditional", "Indian Classical"],
    instagram_url: "https://www.instagram.com/adityanairproduction",
    youtube_url: "https://www.youtube.com/@Adityanairproduction",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/RHUAu847UsH3Mi42tx9oREx3H5QTfyYLFy6PJxdM-uwLHrFiwA2ToWchkx0_KOBQR-zO8SSGKw=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/54Ue_zK5wVsboKPlNjnHDhtIHh22tZCOPLNtjamMyGFKt4BXl9ISO5pOsnMnTnkgQ1WLYTJZ4g=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/aL3vA3d-K0E/hqdefault.jpg"
    }
  },
  {
    name: "Aditya Rikhari",
    bio: "Aditya Rikhari is an Indian indie-pop singer-songwriter and composer from New Delhi known for heartfelt hits such as 'Samjho Na', 'Faasle', 'Sidekick', 'Teri Yaad', and 'Kya Karein'.",
    country: "India",
    genres: ["Indie Pop", "Singer-Songwriter", "Romantic Pop", "Acoustic"],
    instagram_url: "https://www.instagram.com/adityarikhari",
    youtube_url: "https://www.youtube.com/@adityarikhari",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/szYQwddyXx-XcOXwmShVo35RNXNAAB1Og6XXPe7NPGwWOgUU3leNWXZmKY4dWAA2xgkMatoNvws=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/ZLbe8WgTtjzTEe7p_52lPyIv4p616vWWWkRuwDf5uyOrBCb4DEl8Gjmlb09wm3kPIERh5ODaig=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/M5rUvO98rQ8/hqdefault.jpg"
    }
  },
  {
    name: "Akasa Singh",
    bio: "Akasa Singh, known mononymously as Akasa, is an Indian pop singer and performer renowned for breakthrough tracks like 'Kheech Meri Photo', 'Naagin', 'Thug Ranjha', and 'Shola'.",
    country: "India",
    genres: ["Bollywood", "Indian Pop", "Dance-Pop", "Playback"],
    instagram_url: "https://www.instagram.com/akasasingh",
    youtube_url: "https://www.youtube.com/@AKASAsingofficial",
    facebook_url: null,
    twitter_url: "https://twitter.com/AkasaSinghh",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/hrqQshn6FsFrCo_GNRrPCk0KLX0HqF3YuL2BQzkg6jRAiYh3McjkCj7vB-UnvXnGZdR-XrK4=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/9ROH5Dq9BjLeHlnYnvy5XM1sEhYhW45PSXuVelPlWNDGJnzQA8m6-zU3FudHaM0rPf_on5SIoA=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/9/95/Akasa-Singh-grace-the-premiere-of-Air-Courting-A-Legend_%28cropped%29.jpg"
    }
  },
  {
    name: "Chinmayi Sripada",
    bio: "Chinmayi Sripada is an acclaimed Indian playback singer, voice actor, and entrepreneur, celebrated for iconic songs including 'Titli', 'Tere Bina', 'Mast Magan', and numerous Tamil and Telugu hits.",
    country: "India",
    genres: ["Carnatic", "Playback", "Indian Classical", "Pop"],
    instagram_url: "https://www.instagram.com/chinmayisripada",
    youtube_url: "https://www.youtube.com/@chinmayisripada",
    facebook_url: "https://www.facebook.com/ChinmayiSripada",
    twitter_url: "https://twitter.com/Chinmayi",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://upload.wikimedia.org/wikipedia/commons/0/0c/Chinmayi_Sripada.JPG",
      banner: "https://upload.wikimedia.org/wikipedia/commons/b/b5/Chinmayi_at_2009.jpg",
      cover: "https://upload.wikimedia.org/wikipedia/commons/c/c9/Chinmayi.JPG"
    }
  },
  {
    name: "Faheem Abdullah",
    bio: "Faheem Abdullah is an independent Kashmiri singer-songwriter and composer widely acclaimed for his emotive melodies including the chart-topping Kashmiri-Urdu track 'Ishq', 'Jhelum', and 'Waav'.",
    country: "India",
    genres: ["Kashmiri Folk", "Indie Folk", "Sufi Pop", "Acoustic"],
    instagram_url: "https://www.instagram.com/faheemabdullahworld",
    youtube_url: "https://www.youtube.com/@faheemabdullahworld",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/b4ae1JSCSn_BiCFWexMjlJ5i2sUw5ejoxqqS6G1Q9Fzk7FI4S58Od-KA8OySbmv-EWNiCroU4w=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/OJbI8A1FVU5lZBzVmXhfn8HEFYXL9KbKw_krJqwL-zvGm0snytvUnRIGiscmUdbO-sdSISBKLg=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/S9jK15F4y4w/hqdefault.jpg"
    }
  },
  {
    name: "Hansika Pareek",
    bio: "Hansika Pareek is an Indian singer-songwriter known for her soulful acoustic renditions and independent originals such as 'Ratiyaan', 'Kaise Ab Kahein', and 'Galat Fehmai'.",
    country: "India",
    genres: ["Indie Pop", "Acoustic", "Singer-Songwriter", "Soul"],
    instagram_url: "https://www.instagram.com/hansikapareek",
    youtube_url: "https://www.youtube.com/@hansikaapareek",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/2wQ7yA1dAkdgK0Dpe7pOi6ODikyZwVw3ORFjkWG2wYXoV6ueofrtAsRYDF31MGyj3kgPjW3SBw=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/lOWy7Ouz4XQz1ywF-gAAWN-SrRPTBMzqMe_5KpFOZwPJGS4hy8Og3wD1lgdB7FyiC03DoNd0=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/7wXf39w1K0k/hqdefault.jpg"
    }
  },
  {
    name: "K.S. Chithra",
    bio: "Krishnan Nair Shantakumari Chithra, known as K.S. Chithra, is a legendary Indian playback singer and Carnatic musician who has recorded over 25,000 songs across Indian languages, winning six National Film Awards.",
    country: "India",
    genres: ["Carnatic", "Playback", "Indian Classical", "Devotional"],
    instagram_url: "https://www.instagram.com/kschithra",
    youtube_url: null,
    facebook_url: "https://www.facebook.com/KSChithra",
    twitter_url: "https://twitter.com/KSChithra",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://upload.wikimedia.org/wikipedia/commons/3/35/K_S_Chithra.jpg",
      banner: "https://upload.wikimedia.org/wikipedia/commons/a/a9/K.S.Chithra_Jan_2015_03.jpg",
      cover: "https://upload.wikimedia.org/wikipedia/commons/5/5a/K.S.Chithra_Jan_2015_04.jpg"
    }
  },
  {
    name: "Kushagra Thakur",
    bio: "Kushagra Thakur is an Indian independent singer, songwriter, and composer recognized for his emotive pop ballads and acoustic singles including 'Finding Her', 'Dard', and 'Better With You'.",
    country: "India",
    genres: ["Indie Pop", "Acoustic Pop", "Singer-Songwriter", "Hindi Pop"],
    instagram_url: "https://www.instagram.com/kushagra_thakur",
    youtube_url: "https://www.youtube.com/@HindustaniSingerKushagra",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/Ze1V8mbyi77yW3XiwMDc9CUum7v77_sXmSrKt6cDvV5kt4-4xuKuryqrgTro904pvyMQZXqGxA=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/z_9Y5tJA-gRVsJSE2DDvucRDqFLWjEjGOUpjiaJ0M4oWv-EQhvRQqKipI1vTXnRTvM7ydUEvaK4=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/zWbEa_c5p58/hqdefault.jpg"
    }
  },
  {
    name: "Maahi Mukherjee",
    bio: "Maahi (Maahi Mukherjee) is an emerging Indian singer and songwriter, son of renowned playback singer Shaan, known for his vibrant pop singles such as 'Sorry' and 'Jaadugari'.",
    country: "India",
    genres: ["Indian Pop", "Pop Rock", "Singer-Songwriter"],
    instagram_url: "https://www.instagram.com/maahiforyou",
    youtube_url: "https://www.youtube.com/@Maahi_Official",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/O2lZtUGuYSEs9KdVRW3V6VbOC2x0dU8biqwPB0JIPqcHbJDF4pjdXPpAyyWUBvt_5i4u2owt=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/BvC4Hhem-udD1mADt2ddvtDwueabBO3aCFTtTM2uyPOP-K2yE4LZY06rz_rmJP7G8JmrJzB3=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/mI6PqM5_U84/hqdefault.jpg"
    }
  },
  {
    name: "Mitraz",
    bio: "Mitraz is an Indian independent music duo formed by Pratik and Sahil, acclaimed for their viral fusion of pop, R&B, and electronic music in hits like 'Akhiyaan', 'Muskurahat', and 'Gulaab'.",
    country: "India",
    genres: ["Indie Pop", "R&B", "Electro Pop", "Lo-Fi"],
    instagram_url: "https://www.instagram.com/mitrazmusic",
    youtube_url: "https://www.youtube.com/@MITRAZ",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/QZRoBhokFysWrQhKg4tDDXr5PYlcq4c_EmVRaXG2BxQxNoM1UvpjNgEvvlmUvkCE8YhYgXeY=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/QzVzzAhwELTiyuL-ltxRdepMr2udFn3THWwpjCnv_djhM731PXOIm5WqzVYY9jg5OmQzFIdeg=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/6fF8q2Z66kI/hqdefault.jpg"
    }
  },
  {
    name: "Noor Chahal",
    bio: "Noor Chahal is a Punjabi singer, songwriter, and actress who rose to prominence through popular tracks like 'Ik Kahani', 'Malang', 'Suitan Wale', and 'Ranjha'.",
    country: "India",
    genres: ["Punjabi Pop", "Folk", "Indie Pop"],
    instagram_url: "https://www.instagram.com/noorchahal_",
    youtube_url: "https://www.youtube.com/@noorchahal_",
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/7FfUWofLKcXZ2K_nrTucIldhZTk1Nqm4amLhaVCFec3f9fja6-K12zetJA6AuCY9YGC_4R5p=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/7yzvscATedSQRVp8gFEl58u9YEru2uPCnZJ9BdXLN17TuuXtb_ZZxUD5-PceE4Naj3G4Rtqo=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/4vD8G8N1Qio/hqdefault.jpg"
    }
  },
  {
    name: "Payal Dev",
    bio: "Payal Dev is a prominent Indian playback singer and music composer who has composed and sung numerous chartbusters, including 'Genda Phool', 'Tum Hi Aana', 'Baarish', and 'Dil Chahte Ho'.",
    country: "India",
    genres: ["Bollywood", "Indian Pop", "Playback", "Romantic"],
    instagram_url: "https://www.instagram.com/payaldevofficial",
    youtube_url: "https://www.youtube.com/@PayalDevOfficial",
    facebook_url: "https://www.facebook.com/PayalDevOfficial",
    twitter_url: "https://twitter.com/payaldevofficial",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/qxElLe1TyvE0ZAbiyb0k1Xll4kaqBgTU5PNB3jIHPZvX40rwC4dBX0GbjSAHkVwCp4BRWxW7OQ=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/ul72b9taBMy8MNA1au5hxzDmHsc6gHINwnLRU756bDEUHOLkJCbFCOKcfFRZcQnFgXE6dk3n=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/a_6aJ5J4-7g/hqdefault.jpg"
    }
  },
  {
    name: "Ritviz",
    bio: "Ritviz Srivastava, known as Ritviz, is an Indian electronic music producer, singer, and songwriter known for his distinct fusion of Indian classical elements with electronic dance music in hits like 'Udd Gaye', 'Liggi', 'Sage', and 'Jeet'.",
    country: "India",
    genres: ["Electronic", "Indian Electronic", "EDM", "Indie Pop"],
    instagram_url: "https://www.instagram.com/vizdumb",
    youtube_url: "https://www.youtube.com/@ritvizji",
    facebook_url: "https://www.facebook.com/whoknowsritviz",
    twitter_url: "https://twitter.com/RITVIZ",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/hTfptl3AebbuI5O2TcTSYHpkVyTcgKZjCaPPMKwUV7FGNJXmRipQ5BEvsXdu8cISW38OZWCgZA=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/MykVxbghzlElsKE7V_crQZ7b4mGx50auMWj2ccr3frfLmYkpazwzCb9lstku1vf29rXNlxu4GA=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/e/e1/Mimmi_Album_Launch_Tour%2C_Bengaluru%2C_2023.jpg"
    }
  },
  {
    name: "Ronkini Gupta",
    bio: "Ronkini Gupta is an Indian classical vocalist and playback singer renowned for her critically acclaimed film performances including 'Rafu' (Tumhari Sulu) and 'Chaav Laaga' (Sui Dhaaga).",
    country: "India",
    genres: ["Hindustani Classical", "Playback", "Sufi", "Fusion"],
    instagram_url: "https://www.instagram.com/guptaronkini",
    youtube_url: "https://www.youtube.com/@ronkinigupta",
    facebook_url: "https://www.facebook.com/ronkiniguptaofficial",
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/xfPv63MDR4ElFGAIGOr5dXxRDZbRNPfoiIz-iaMgYkz24-IferA6yrZ6aZXBZLNI0EKtIukJUQ=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/bKQfJnibzIJRBxg4ybQgIEGk5tHI5Vkfm3EyKd71ASOpOp-BzQlZh-EvOXQiFF_xxh0vvTzDRzGE=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/5e7lDkW_h_g/hqdefault.jpg"
    }
  },
  {
    name: "Shweta Mohan",
    bio: "Shweta Mohan is a four-time Filmfare Award-winning Indian playback singer who has recorded thousands of songs across Tamil, Malayalam, Telugu, Kannada, and Hindi cinema.",
    country: "India",
    genres: ["Playback", "Carnatic", "Indian Classical", "Pop"],
    instagram_url: "https://www.instagram.com/shwetamohanmusic",
    youtube_url: null,
    facebook_url: "https://www.facebook.com/shwetamohanmusic",
    twitter_url: "https://twitter.com/_ShwetaMohan_",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://upload.wikimedia.org/wikipedia/commons/9/90/SwethaMohan.jpg",
      banner: "https://upload.wikimedia.org/wikipedia/commons/4/4b/Swetha.jpg",
      cover: "https://upload.wikimedia.org/wikipedia/commons/4/41/Shweta_Mohan.jpg"
    }
  },
  {
    name: "Sujatha Mohan",
    bio: "Sujatha Mohan is a revered Indian playback singer with a career spanning over four decades and more than 10,000 recorded songs across South Indian cinema and Hindi films.",
    country: "India",
    genres: ["Playback", "Carnatic", "Indian Classical", "Melody"],
    instagram_url: "https://www.instagram.com/sujathamohanofficial",
    youtube_url: null,
    facebook_url: "https://www.facebook.com/SujathaMohanOfficial",
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://upload.wikimedia.org/wikipedia/commons/0/07/Sujatha.jpg",
      banner: "https://upload.wikimedia.org/wikipedia/commons/9/9f/Sujatha_mohan.JPG",
      cover: "https://upload.wikimedia.org/wikipedia/commons/7/7b/Sujatha_mohan_on_stage_%28cropped%29.jpg"
    }
  },
  {
    name: "Sultana Nooran",
    bio: "Sultana Nooran is an acclaimed Indian Sufi singer and one half of the celebrated Nooran Sisters duo, renowned for high-energy Sufi and qawwali masterpieces such as 'Patakha Guddi' and 'Tung Tung Baje'.",
    country: "India",
    genres: ["Sufi", "Qawwali", "Punjabi Folk", "Playback"],
    instagram_url: null,
    youtube_url: null,
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://i.ytimg.com/vi/Pt0nqbSJiEE/hqdefault.jpg",
      banner: "https://i.ytimg.com/vi/vF3zC8q0f84/hqdefault.jpg",
      cover: "https://i.ytimg.com/vi/c_r_c57G3_4/hqdefault.jpg"
    }
  },
  {
    name: "Tanya Kakkar",
    bio: null,
    country: null,
    genres: null,
    instagram_url: null,
    youtube_url: null,
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: null,
      banner: null,
      cover: null
    }
  },
  {
    name: "Varun Jain",
    bio: "Varun Jain is an Indian playback singer and musician known for delivering major Bollywood hits including 'Tere Vaaste' from Zara Hatke Zara Bachke and 'Tumhare Hi Rahenge Hum' from Stree 2.",
    country: "India",
    genres: ["Bollywood", "Playback", "Romantic Pop", "Acoustic"],
    instagram_url: "https://www.instagram.com/varun_wave",
    youtube_url: null,
    facebook_url: null,
    twitter_url: null,
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://c.saavncdn.com/artists/Varun_Jain_001_20241118065126_500x500.jpg",
      banner: "https://i.ytimg.com/vi/akymZkp_6YI/hqdefault.jpg",
      cover: "https://i.ytimg.com/vi/P2M8T_y9P_A/hqdefault.jpg"
    }
  },
  {
    name: "Yasser Desai",
    bio: "Yasser Desai is an award-winning Indian playback singer and songwriter known for hit songs including 'Makhna', 'Jogi', 'Pallo Latke', 'Naino Ne Baandhi', and 'Aankhon Mein Aansoo'.",
    country: "India",
    genres: ["Bollywood", "Playback", "Romantic Pop", "Sufi"],
    instagram_url: "https://www.instagram.com/yasserdesai",
    youtube_url: "https://www.youtube.com/@YasserDesaiOriginals",
    facebook_url: "https://www.facebook.com/yasserdesaimusic",
    twitter_url: "https://twitter.com/YasserDesai",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://upload.wikimedia.org/wikipedia/commons/5/51/Yasser_Desai.jpg",
      banner: "https://upload.wikimedia.org/wikipedia/commons/7/71/YasserDesai.jpg",
      cover: "https://yt3.googleusercontent.com/NkqtqWGWlB8Uh6YxHhqIgBn7JtrBVj9FnaLzBAlBsFCHqaeK7KIgOchouK2I1bWRlp7uQE3j=s900-c-k-c0x00ffffff-no-rj"
    }
  },
  {
    name: "Zaeden",
    bio: "Sahil Sharma, known professionally as Zaeden, is an Indian singer, songwriter, and electronic music producer famous for hits such as 'tere bina', 'kya karoon', 'dooriyan', and 'socha na tha'.",
    country: "India",
    genres: ["Indie Pop", "Electronic Pop", "Singer-Songwriter", "EDM"],
    instagram_url: "https://www.instagram.com/zaeden",
    youtube_url: "https://www.youtube.com/@zaedenmusic",
    facebook_url: "https://www.facebook.com/zaedenmusic",
    twitter_url: "https://twitter.com/zaedenmusic",
    threads_url: null,
    website_url: null,
    images: {
      photo: "https://yt3.googleusercontent.com/rQh02s7rg33rb7tGZRQzdUV8769LCeOJWBtJestSzkzTAnsYgGFR_tWjci1Bc4Uk2LPUoZhR=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/GSvRxCmc0XjCf9GTAkghNGo2DPmdVisWbDVbPGXZcKBnUHKb7zoi6NXYxednwuCdktZfZjbZ=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/c/cb/Hawa_Karda.jpg"
    }
  },
  {
    name: "Bring Me The Horizon",
    bio: "Bring Me The Horizon are an English rock band formed in Sheffield in 2004, renowned for their genre-bending sound transitioning from deathcore and metalcore to electronic rock and alternative pop on albums like 'Sempiternal', 'That's the Spirit', and 'POST HUMAN: NeX GEn'.",
    country: "United Kingdom",
    genres: ["Metalcore", "Alternative Rock", "Post-Hardcore", "Electronic Rock"],
    instagram_url: "https://www.instagram.com/bmthofficial",
    youtube_url: "https://www.youtube.com/@BringMeTheHorizon",
    facebook_url: "https://www.facebook.com/bmthofficial",
    twitter_url: "https://twitter.com/bmthofficial",
    threads_url: null,
    website_url: "https://www.bmthofficial.com",
    images: {
      photo: "https://yt3.googleusercontent.com/DtwWuhUvK1w3kmOAp7TY9JappfQOE6_V8hOguWketQW66x-ha92H7c2-cZWkNYAd_OXNWUGx=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/TmTc_gXJZPpzceACU4D9UwDSQtIOKzPojRXKJs3NDq4_jD_VghPl7k60O0_d8u-d8D1YwINOvQ=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/8/8e/Bring_Me_the_Horizon_015.jpg"
    }
  },
  {
    name: "Dave",
    bio: "David Orobosa Omoregie, known mononymously as Dave (or Santan Dave), is an acclaimed British rapper and producer celebrated for his socially conscious lyricism on Mercury Prize and Brit Award-winning albums 'Psychodrama' and 'We're All Alone in This Together'.",
    country: "United Kingdom",
    genres: ["British Hip Hop", "Grime", "Conscious Hip Hop", "UK Rap"],
    instagram_url: "https://www.instagram.com/santandave",
    youtube_url: "https://www.youtube.com/@santandave",
    facebook_url: null,
    twitter_url: "https://twitter.com/santandave1",
    threads_url: null,
    website_url: "https://santandave.com",
    images: {
      photo: "https://yt3.googleusercontent.com/c1T5bmcPzqJVdG_CpBdym5ypxaWJs9um7GVkt2kv0ebWXAM9QTsGJHQp10HHdTeNvUkaVDTY=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/zpeMChkOOBTrICa9Xk-PJjDy5meXXBHGz4XxPIc-F6mrh985tX8-fHKocgL9ow3NmbY9JT0u0gg=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/b/b3/Santan_Dave_%28cropped%29.jpg"
    }
  },
  {
    name: "Enrique Iglesias",
    bio: "Enrique Iglesias is a Spanish singer-songwriter recognized as the 'King of Latin Pop', having sold more than 70 million records worldwide with global blockbusters including 'Hero', 'Bailando', 'I Like It', and 'Escape'.",
    country: "Spain",
    genres: ["Latin Pop", "Pop", "Dance-Pop", "Reggaeton"],
    instagram_url: "https://www.instagram.com/enriqueiglesias",
    youtube_url: "https://www.youtube.com/@enriqueiglesias",
    facebook_url: "https://www.facebook.com/Enrique",
    twitter_url: "https://twitter.com/enriqueiglesias",
    threads_url: null,
    website_url: "https://www.enriqueiglesias.com",
    images: {
      photo: "https://yt3.googleusercontent.com/kYe56za0VurtSHjxdg7tH8SaKQDtRxZdnOGlXp_ijCGMUZHIPQjsR57OGP6Npgj7XK_8UEZTTw8=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/tnOJyOyiYcHP315e5PFQ3Rl_m8fz1z2jgImQJ5ycRZv0OJ6-dJdM6NgtJQj3NaMMwpgv1K_CiQ=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/7/7b/Enrique_Iglesias_2015_%28Cropped%29_%28cropped%29.jpg"
    }
  },
  {
    name: "Jelly Roll",
    bio: "Jason Bradley DeFord, known professionally as Jelly Roll, is an American Grammy-nominated singer, songwriter, and rapper whose blend of country, rock, and hip-hop produced multi-platinum anthems such as 'Need a Favor', 'Save Me', and 'Son of a Sinner'.",
    country: "United States",
    genres: ["Country Rock", "Southern Rock", "Country Pop", "Hip Hop"],
    instagram_url: "https://www.instagram.com/jellyroll615",
    youtube_url: "https://www.youtube.com/@JellyRoll",
    facebook_url: "https://www.facebook.com/therealjellyroll",
    twitter_url: "https://twitter.com/JellyRoll615",
    threads_url: null,
    website_url: "https://jellyroll615.com",
    images: {
      photo: "https://yt3.googleusercontent.com/wnydyr24NCNCAaFNrUGBx0O5m8pl5Whr4_5z91evRJKGxE4njfGBxPYjuW6wo2zk6CHzPMtehg=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/5MfYHUEOgGBDz4znkzVl0S4-vG0QOnX8oGQU-yyECD7wy1Rug5qw1mdlV99DiKKo81QnSHUHDQ=w1060-fcrop64=1",
      cover: "https://i.ytimg.com/vi/x9vV9G8pYjM/hqdefault.jpg"
    }
  },
  {
    name: "Latto",
    bio: "Alyssa Michelle Stephens, known as Latto (formerly Mulatto), is an American rapper and singer who gained international prominence with her multi-platinum Billboard Hot 100 hit 'Big Energy' and chart-topping collaborations like 'Seven'.",
    country: "United States",
    genres: ["Hip Hop", "Trap", "Southern Hip Hop", "R&B"],
    instagram_url: "https://www.instagram.com/latto777",
    youtube_url: "https://www.youtube.com/@Latto777",
    facebook_url: "https://www.facebook.com/BigLatto",
    twitter_url: "https://twitter.com/Latto",
    threads_url: null,
    website_url: "https://www.biglatto.com",
    images: {
      photo: "https://yt3.googleusercontent.com/7TcZjIMuPR6qEHhIOm7YQn7sKDDS5PqHfmfufgpppLwQkd-K9HvKCDDVskmdiElxK1EmuQQ3aQ=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/5s7lTAJdqhskY5N2qI0pFAopOsyAhe7SbqCJ_PhvAg0Aw6cI5zzdrARgqoujf2G7oexbJLk5-w=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/f/f7/Latto_in_2023.jpg"
    }
  },
  {
    name: "Pharrell Williams",
    bio: "Pharrell Williams is a 13-time Grammy Award-winning American record producer, singer, songwriter, and Men's Creative Director at Louis Vuitton, known for solo hits like 'Happy' and groundbreaking productions with The Neptunes.",
    country: "United States",
    genres: ["Hip Hop", "R&B", "Funk", "Pop"],
    instagram_url: "https://www.instagram.com/pharrell",
    youtube_url: "https://www.youtube.com/@Pharrell",
    facebook_url: "https://www.facebook.com/Pharrell",
    twitter_url: "https://twitter.com/Pharrell",
    threads_url: null,
    website_url: "https://pharrellwilliams.com",
    images: {
      photo: "https://yt3.googleusercontent.com/LtoZFEyh1hUGli1q-KPUc9EyYCQSFWif6pjc7fz8SQbS8W_LDhWUTZbptouwWLcXzJjn7r5p=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/mEFxZaTdpczYfYFvZikbVtWrOJsftFJDg3bx15O-6s5iGlrsvff-lCqIMYad7QsOuu9P9RdksE0=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/e/e4/Pharrell_Williams_at_The_Lion_King_European_Premiere_2019.png"
    }
  },
  {
    name: "Pierce The Veil",
    bio: "Pierce The Veil is an American post-hardcore rock band from San Diego, California, founded by brothers Vic and Mike Fuentes, known for emotionally charged anthems like 'King for a Day', 'A Match Into Water', and album 'Collide with the Sky'.",
    country: "United States",
    genres: ["Post-Hardcore", "Alternative Rock", "Pop Punk", "Emo"],
    instagram_url: "https://www.instagram.com/piercetheveil",
    youtube_url: "https://www.youtube.com/@piercetheveil",
    facebook_url: "https://www.facebook.com/PierceTheVeil",
    twitter_url: "https://twitter.com/piercetheveil",
    threads_url: null,
    website_url: "https://piercetheveil.net",
    images: {
      photo: "https://yt3.googleusercontent.com/rxZhOU9CXcOrDHzPJuzwJ-Gpceq3CB7bV-IydN_AC0lDiiibJc4ehICvd6WVeTau_DRTmoBpiA=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/Fs-_UFjCFugtxy8gT563dcVwgeQ5OAWa4GqbruPD954BajUrDThLaceL5ZdKDoYZ7wKU9cuxqzg=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/7/76/Pierce_The_Veil_Vic_Fuentes_2016_K%C3%B6ln_7.jpg"
    }
  },
  {
    name: "Ricky Martin",
    bio: "Enrique Martín Morales, known as Ricky Martin, is a multi-Grammy Award-winning Puerto Rican singer and actor acclaimed as the pioneer of the Latin pop explosion with global hits like 'Livin' la Vida Loca', 'The Cup of Life', and 'She Bangs'.",
    country: "Puerto Rico",
    genres: ["Latin Pop", "Dance-Pop", "Reggaeton", "Latin Ballad"],
    instagram_url: "https://www.instagram.com/ricky_martin",
    youtube_url: "https://www.youtube.com/@rickymartin",
    facebook_url: "https://www.facebook.com/RickyMartinOfficialPage",
    twitter_url: "https://twitter.com/ricky_martin",
    threads_url: null,
    website_url: "https://www.rickymartinmusic.com",
    images: {
      photo: "https://yt3.googleusercontent.com/EFrrgdVLsQ8MgVq_7D6N-gyDPK3GVJNrAmI2hymvaa_gYQ8El2bw3b4eEQLtcNv410eXrxvuCg=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/Xpt5NpDoJPLBpL5412g24c1PfCkxaGbKkEs4O69ruNtUdym4ByOZAe4dtbMMyMygYTSdw23rQA=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/a/ae/Ricky_Martin_Golden_Globe_Awards_2018.jpg"
    }
  },
  {
    name: "Sleep Token",
    bio: "Sleep Token is an anonymous British alternative metal collective led by frontman Vessel, renowned for combining progressive metal, ambient pop, R&B, and electronic genres on celebrated albums such as 'Take Me Back to Eden'.",
    country: "United Kingdom",
    genres: ["Alternative Metal", "Progressive Metal", "Post-Metal", "Ambient Pop"],
    instagram_url: "https://www.instagram.com/sleep_token",
    youtube_url: "https://www.youtube.com/@SleepToken",
    facebook_url: "https://www.facebook.com/sleeptoken",
    twitter_url: "https://twitter.com/Sleep_Token",
    threads_url: null,
    website_url: "https://www.sleep-token.com",
    images: {
      photo: "https://yt3.googleusercontent.com/7okZTiXFj3Qx57rjxjTDliqcT_2o8LGzlwIxtGIdQDuvRqAQVZV-02ItzU0Nrxp1Y8vyEfWsVg=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/CQ1hNpdgkCZnPkNOJbuTVu5PTmBn1UgXS9QjiQXcIuuIbmOiaduWNP4kxUjwT7N-5jImKANjKQ=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/a/a7/Vessel_SP2024.jpg"
    }
  },
  {
    name: "Stormzy",
    bio: "Michael Ebenezer Kwadjo Omari Owuo Jr., known as Stormzy, is a British grime and hip-hop MC who made history with his UK number-one albums 'Gang Signs & Prayer' and 'Heavy Is the Head' and landmark Glastonbury headline performance.",
    country: "United Kingdom",
    genres: ["Grime", "UK Hip Hop", "Gospel Hip Hop", "Afrobeats"],
    instagram_url: "https://www.instagram.com/stormzy",
    youtube_url: "https://www.youtube.com/@stormzy",
    facebook_url: "https://www.facebook.com/stormzyofficial",
    twitter_url: "https://twitter.com/stormzy",
    threads_url: null,
    website_url: "https://stormzy.com",
    images: {
      photo: "https://yt3.googleusercontent.com/l4cCMyyXpQ_enlNPfDKrlewx5wIMyPs_KTmq27JeAo8fBkUgSWpcefxFnRd_l1Ng76Z648-C3cM=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/kUHgFFukY5jI835-d8cg4Kh5mQrL8FdwjqBoeJ6wK1mbkrpC8gFZga93osw7tis4qZ5i3iNHyy4=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/e/e9/Stormzy_Lagos_2015.jpg"
    }
  },
  {
    name: "Tems",
    bio: "Temilade Openiyi, known as Tems, is a Grammy Award-winning Nigerian singer, songwriter, and record producer recognized globally for her distinct voice on hits like 'Free Mind', 'Higher', 'Wait for U', and album 'Born in the Wild'.",
    country: "Nigeria",
    genres: ["Afrobeats", "R&B", "Neo Soul", "Afropop"],
    instagram_url: "https://www.instagram.com/temsbaby",
    youtube_url: "https://www.youtube.com/@temsbaby",
    facebook_url: "https://www.facebook.com/temsbaby",
    twitter_url: "https://twitter.com/temsbaby",
    threads_url: null,
    website_url: "https://www.leadingvibe.com",
    images: {
      photo: "https://yt3.googleusercontent.com/VKYzt0ApuZmmAoR1BZTyJvFC2tEOX2brBsHD3REYijETJgxhgKLOaw_5bM6xjAjEZfsnorI1sg=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/z2Jq8DIfk9oUeAt1ZGniibFC-Rl5xVHlHDdUK9sI3MHPsNuo_OkeXoWysDKzlQM52g50wX_enPs=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/c/cc/Tems_in_2025.jpg"
    }
  },
  {
    name: "The Kid LAROI",
    bio: "Charlton Kenneth Jeffrey Howard, known professionally as The Kid LAROI, is an Australian rapper and singer who gained worldwide stardom with smash singles 'STAY' (with Justin Bieber) and 'WITHOUT YOU', along with his debut studio album 'THE FIRST TIME'.",
    country: "Australia",
    genres: ["Hip Hop", "Pop Rap", "Alternative Pop", "Trap"],
    instagram_url: "https://www.instagram.com/thekidlaroi",
    youtube_url: "https://www.youtube.com/@thekidlaroi",
    facebook_url: "https://www.facebook.com/thekidlaroi",
    twitter_url: "https://twitter.com/thekidlaroi",
    threads_url: null,
    website_url: "https://www.thekidlaroi.com",
    images: {
      photo: "https://yt3.googleusercontent.com/7q-PLDAfJp0ypdFntQzo_j4CI1syai6lGrjGr1y_WoAbxaPP5fNkCgz6ZbeewAVJQdHKmOsV8w=s900-c-k-c0x00ffffff-no-rj",
      banner: "https://yt3.googleusercontent.com/ev_03mceK7cXTjaBupRsrE5lX7hX8n82Pt2lhruoxb59m9NNAiadMCCSbi_g8v5a_xXGpkRa=w1060-fcrop64=1",
      cover: "https://upload.wikimedia.org/wikipedia/commons/e/e1/The_Kid_Laroi_2022.png"
    }
  }
];

// Merge with target_33_current.json by artist name to attach exact db id and slug
const target33 = JSON.parse(fs.readFileSync('tunex/scripts/target_33_current.json', 'utf8'));
const targetByName = new Map(target33.map(t => [t.name, t]));

const validatedDataset = [];
for (const a of rawArtists) {
  const match = targetByName.get(a.name);
  if (!match) {
    throw new Error(`Target artist not found in DB: ${a.name}`);
  }
  
  // Build social_links object
  const socialLinksObj = {};
  if (a.instagram_url) socialLinksObj.instagram = a.instagram_url;
  if (a.youtube_url) socialLinksObj.youtube = a.youtube_url;
  if (a.facebook_url) socialLinksObj.facebook = a.facebook_url;
  if (a.twitter_url) {
    socialLinksObj.x = a.twitter_url;
    socialLinksObj.twitter = a.twitter_url;
  }
  if (a.website_url) socialLinksObj.website = a.website_url;
  if (a.threads_url) socialLinksObj.threads = a.threads_url;

  validatedDataset.push({
    id: match.id,
    slug: match.slug,
    name: a.name,
    bio: a.bio,
    country: a.country,
    genres: a.genres,
    instagram_url: a.instagram_url,
    youtube_url: a.youtube_url,
    facebook_url: a.facebook_url,
    twitter_url: a.twitter_url,
    website_url: a.website_url,
    threads_url: a.threads_url,
    social_links: Object.keys(socialLinksObj).length > 0 ? socialLinksObj : null,
    source_images: a.images
  });
}

console.log(`Validated dataset prepared for ${validatedDataset.length} artists.`);
fs.writeFileSync('tunex/scripts/validated_33_dataset.json', JSON.stringify(validatedDataset, null, 2));
