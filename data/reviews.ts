// Real Google reviews of Housus Real Estate, copied word for word from the Google listing on 30 Nov 2026 (C-W-41).
// All 20 Google reviews are 5 stars; the 5 that are a star rating with no written text are left out of the carousel.
// `agents` lists the agents a review names, so the agents page can show each agent their own reviews.
export type Review = {
  name: string;
  initials: string;
  text: string;
  agents?: string[];
};

export const reviews: Review[] = [
  {
    name: "JW How",
    agents: ["Daryl Toh", "Isabel Tan"],
    initials: "JH",
    text: "We had a good time viewing a few properties with Daryl and Isabel until my husband and I eventually found a property that we can now call home. Both Daryl and Isabel were very patient and professional through the whole property purchase process and most importantly, they are a lovely couple who are not pushy.",
  },
  {
    name: "joanne ulrica",
    agents: ["Daryl Toh", "Isabel Tan"],
    initials: "JU",
    text: "We had a wonderful experience working with Daryl and Isabel. They were attentive, knowledgeable and genuinely took the time to understand our needs and preferences. Throughout the entire process, they provided honest advice and made everything smooth and stress-free. What we appreciated most was their sincerity and no-pressure approach. Highly recommended to anyone looking for their next home!",
  },
  {
    name: "mariam ismail",
    agents: ["Christine Cheng"],
    initials: "MI",
    text: "Christine is an excellent property agent. She is knowledgeable, responsive and always on the ball. She understands the property market well, is quick to answer any questions, and keeps you updated throughout the process. I would highly recommend her if you are looking for someone reliable.",
  },
  {
    name: "Seng Kean Tan",
    agents: ["Christine Cheng", "Melvin Teh"],
    initials: "ST",
    text: "Housus helped us found a place call home, where a beautiful chapter will begin. Special shout-out to Christine and Melvin for going above and beyond. Thank you for making the journey so meaningful for my family and I",
  },
  {
    name: "Christian Chia",
    initials: "CC",
    text: "Most trusted service we’ve experienced so far when it comes to property hunting. They don’t sell houses… rather, they help families find their dream home. Responsible, genuine and trustworthy!",
  },
  {
    name: "Lucas Ooi",
    initials: "LO",
    text: "Prompt fast and knowlegeable",
  },
  {
    name: "Nur Suhadah",
    agents: ["Melvin Teh", "Christine Cheng"],
    initials: "NS",
    text: "Melvin and Christine have been incredibly sincere and personal throughout the whole process of helping me find a home. They genuinely took the time to understand what I was looking for and made everything so much easier. If you’re looking to buy a property in Malaysia, I would highly recommend Housus Real Estate!",
  },
  {
    name: "kyle ng",
    agents: ["Jonathan Cheng"],
    initials: "KN",
    text: "Johnathan was very helpful and supportive in guiding me all the way from start to post-sale",
  },
  {
    name: "WD Tan",
    agents: ["Christine Cheng"],
    initials: "WT",
    text: "Professionalism and reliability are qualities clients seek in a real estate agent to ensure a smooth transaction process. That is why I engaged Christine Cheng from Housus. She is experienced and has extensive knowledge in real estate and market trends. I feel that she is the best realtor and ensured we had the best deal for our home. Her service is personalised and the viewings, negotiations and paperwork were done efficiently leading to a seamless experience. If you are looking for a realtor that delivers outstanding service, look for Christine Cheng!",
  },
  {
    name: "wil wu",
    agents: ["Jonathan Cheng"],
    initials: "WW",
    text: "Jonathan are friendly and well explain to every single details ,if any questions also reply very fast!!",
  },
  {
    name: "Ali Noudoostbeni",
    agents: ["Jonathan Cheng"],
    initials: "AN",
    text: "I had a very positive experience dealing with Mr. Jonathan Cheng. He is honest, punctual, professional, and extremely cooperative throughout the entire process. His insightful knowledge of the property market and the detailed information he shared helped me tremendously in making the right decision when purchasing my property. What I appreciated most was his transparency and willingness to help, without putting any pressure on me. He was always responsive, patient with my questions, and reliable whenever I needed his assistance. I would highly recommend Mr. Jonathan Cheng to anyone looking for a trustworthy and knowledgeable property professional. Thank you, Jonathan, for all your support and guidance!",
  },
  {
    name: "HP Wu",
    agents: ["Jonathan Cheng"],
    initials: "HW",
    text: "Good service and very helpful. Received a lot of advice from Jonathan, and finally found the dream home in KL!",
  },
  {
    name: "Faith Yoshimi Sakai",
    agents: ["Christine Cheng"],
    initials: "FS",
    text: "Christine Cheng from Housus came highly recommended by friends who had worked with her before, and I’m really glad I reached out to her. Christine is very knowledgeable about the different projects and took the time to really understand what I was looking for. I never felt pressured or that she was simply trying to sell me something. She personally brought me around, explained everything clearly, answered all my questions and was always there to help throughout the process. Even with a tight timeline, she made sure everything was taken care of and the purchase went smoothly. Thank you Christine for making the whole experience so easy and for being so helpful and genuine throughout. I really appreciate it!",
  },
  {
    name: "uma ravinthran",
    agents: ["Christine Cheng"],
    initials: "UR",
    text: "It gives me great pleasure to recommend Christine, whom we first came to know when she assisted our family with the purchase of a property in Kuala Lumpur. Throughout the process, Christine impressed us with her professionalism, patience and genuine willingness to help. She has an excellent understanding of the Kuala Lumpur property market and was always generous in sharing her knowledge and perspective. We particularly valued her openness and honesty — her advice was thoughtful, balanced and always given with our interests in mind. What I appreciate most about Christine is the personal care she brings to her work. Even after the property purchase was completed, she continued to make herself available whenever we needed assistance or guidance. She has helped us on many occasions with matters that went well beyond what would ordinarily be expected of a property agent. Over time, Christine has become much more than our property consultant; she has become a dear family friend whom we trust and value. I am delighted that she has now established her own property consultancy and agency business. With her knowledge, integrity, responsiveness and genuine commitment to her clients, I am confident that she will continue to serve them exceptionally well. I wish Christine every success in this new chapter and would warmly recommend her to anyone looking for trustworthy and professional property advice in Kuala Lumpur.",
  },
  {
    name: "Ravinthran Arumugam",
    agents: ["Christine Cheng"],
    initials: "RA",
    text: "I have had the pleasure of knowing Christine since she assisted me with the purchase of my property in Kuala Lumpur, and I am very pleased to recommend her as she embarks on this new chapter with her own property consultancy and agency business. From the outset, I found Christine to be knowledgeable, professional and refreshingly candid. She has an excellent understanding of the KL property market and, importantly, is prepared to offer an honest and considered view rather than simply tell a client what they may want to hear. I found her advice and insights invaluable when making my property decision. Christine is also exceptionally responsive and dependable. Her commitment does not end when a transaction is completed. She has continued to assist me on numerous occasions, including with matters that were well beyond the normal responsibilities of a property agent. That willingness to help, without hesitation or expectation, says a great deal about her character and approach to her clients. What started as a professional relationship has developed into a friendship with our family, built on trust and mutual respect. In a business where integrity, knowledge and reliability matter enormously, Christine possesses all three. I have been very fortunate to have had her guidance and support and would readily recommend her to anyone considering a property purchase or investment in Kuala Lumpur. My very best wishes to Christine for every success in her new venture.",
  },
  {
    name: "Thomas Mooser",
    agents: ["Christine Cheng"],
    initials: "TM",
    text: "Christine helped me buy my property in Kuala Lumpur, and I couldn’t be happier to have had her as my real estate agent. She guided me through every step, answered all my questions, and made the whole process smooth and stress-free. Highly recommended!",
  },
];
