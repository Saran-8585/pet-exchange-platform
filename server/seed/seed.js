require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Pet = require('../models/Pet');
const CareRequest = require('../models/CareRequest');
const Offer = require('../models/Offer');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const RefreshToken = require('../models/RefreshToken');
const { recalculateTrustScore, checkAndAwardBadges, recalculateAvgRating } = require('../utils/trustScore');

const usersData = [
  { name: 'Admin User', email: 'admin@petexchange.com', password: 'Admin@123', role: 'admin', city: 'Mumbai', neighbourhood: 'Andheri West', phone: '9876543210', isEmailVerified: true, isNeighborVerified: true },
  { name: 'Ravi Sharma', email: 'ravi@petexchange.com', password: 'User@123', city: 'Delhi', neighbourhood: 'Hauz Khas', phone: '9812345678', isEmailVerified: true, isNeighborVerified: true },
  { name: 'Priya Patel', email: 'priya@petexchange.com', password: 'User@123', city: 'Mumbai', neighbourhood: 'Bandra West', phone: '9823456781', isEmailVerified: true, isNeighborVerified: true },
  { name: 'Amit Singh', email: 'amit@petexchange.com', password: 'User@123', city: 'Bangalore', neighbourhood: 'Indiranagar', phone: '9834567812', isEmailVerified: true, isNeighborVerified: false },
  { name: 'Sneha Reddy', email: 'sneha@petexchange.com', password: 'User@123', city: 'Hyderabad', neighbourhood: 'Jubilee Hills', phone: '9845678123', isEmailVerified: true, isNeighborVerified: true },
  { name: 'Vikram Joshi', email: 'vikram@petexchange.com', password: 'User@123', city: 'Pune', neighbourhood: 'Koregaon Park', phone: '9856781234', isEmailVerified: true, isNeighborVerified: false },
  { name: 'Ananya Gupta', email: 'ananya@petexchange.com', password: 'User@123', city: 'Delhi', neighbourhood: 'Dwarka', phone: '9867812345', isEmailVerified: true, isNeighborVerified: true },
  { name: 'Rahul Verma', email: 'rahul@petexchange.com', password: 'User@123', city: 'Bangalore', neighbourhood: 'Whitefield', phone: '9878123456', isEmailVerified: false, isNeighborVerified: false },
  { name: 'Deepika Nair', email: 'deepika@petexchange.com', password: 'User@123', city: 'Chennai', neighbourhood: 'Adyar', phone: '9881234567', isEmailVerified: true, isNeighborVerified: false },
  { name: 'Arjun Mehta', email: 'arjun@petexchange.com', password: 'User@123', city: 'Mumbai', neighbourhood: 'Juhu', phone: '9892345671', isEmailVerified: true, isNeighborVerified: false },
  { name: 'Kavita Desai', email: 'kavita@petexchange.com', password: 'User@123', city: 'Ahmedabad', neighbourhood: 'Satellite', phone: '9813456723', isEmailVerified: true, isNeighborVerified: true },
  { name: 'Rohit Kumar', email: 'rohit@petexchange.com', password: 'User@123', city: 'Delhi', neighbourhood: 'Rohini', phone: '9824567834', isEmailVerified: false, isNeighborVerified: false },
  { name: 'Pooja Malhotra', email: 'pooja@petexchange.com', password: 'User@123', city: 'Chandigarh', neighbourhood: 'Sector 17', phone: '9835678945', isEmailVerified: true, isNeighborVerified: false },
  { name: 'Suresh Iyer', email: 'suresh@petexchange.com', password: 'User@123', city: 'Chennai', neighbourhood: 'Velachery', phone: '9846789056', isEmailVerified: true, isNeighborVerified: true },
  { name: 'Neha Kapoor', email: 'neha@petexchange.com', password: 'User@123', city: 'Bangalore', neighbourhood: 'Koramangala', phone: '9857890167', isEmailVerified: true, isNeighborVerified: false },
  { name: 'Manish Tiwari', email: 'manish@petexchange.com', password: 'User@123', city: 'Lucknow', neighbourhood: 'Gomti Nagar', phone: '9868901278', isEmailVerified: true, isNeighborVerified: false }
];

const petsData = [
  { ownerEmail: 'ravi@petexchange.com', name: 'Max', species: 'Dog', breed: 'Golden Retriever', age: 3, gender: 'Male', size: 'Large', description: 'Friendly golden boy who loves belly rubs', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers'] },
  { ownerEmail: 'ravi@petexchange.com', name: 'Bella', species: 'Cat', breed: 'Persian', age: 2, gender: 'Female', size: 'Small', description: 'Calm and gentle cat, loves lounging', vaccinated: true, friendlyWith: ['Cats', 'Kids'] },
  { ownerEmail: 'priya@petexchange.com', name: 'Charlie', species: 'Dog', breed: 'Beagle', age: 4, gender: 'Male', size: 'Medium', description: 'Energetic beagle who needs daily walks', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers', 'Other Pets'] },
  { ownerEmail: 'priya@petexchange.com', name: 'Coco', species: 'Bird', breed: 'Cockatiel', age: 1, gender: 'Female', description: 'Talking cockatiel, loves whistling', vaccinated: true, friendlyWith: ['Strangers'] },
  { ownerEmail: 'amit@petexchange.com', name: 'Rocky', species: 'Dog', breed: 'Labrador', age: 5, gender: 'Male', size: 'Large', description: 'Gentle giant, great with kids', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers'] },
  { ownerEmail: 'sneha@petexchange.com', name: 'Zara', species: 'Cat', breed: 'Siamese', age: 2, gender: 'Female', size: 'Small', description: 'Curious and playful cat', vaccinated: true, friendlyWith: ['Cats', 'Kids'] },
  { ownerEmail: 'sneha@petexchange.com', name: 'Simba', species: 'Rabbit', age: 1, gender: 'Male', description: 'Fluffy white rabbit, litter trained', vaccinated: true, friendlyWith: ['Kids', 'Strangers'] },
  { ownerEmail: 'vikram@petexchange.com', name: 'Tiger', species: 'Dog', breed: 'German Shepherd', age: 3, gender: 'Male', size: 'Large', description: 'Well-trained guard dog, loyal', vaccinated: true, friendlyWith: ['Dogs', 'Strangers'] },
  { ownerEmail: 'ananya@petexchange.com', name: 'Milo', species: 'Dog', breed: 'Pomeranian', age: 1, gender: 'Male', size: 'Tiny', description: 'Tiny fluffy ball of energy', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers', 'Other Pets'] },
  { ownerEmail: 'ananya@petexchange.com', name: 'Oreo', species: 'Cat', breed: 'Maine Coon', age: 3, gender: 'Male', size: 'Large', description: 'Big fluffy cat, very affectionate', vaccinated: true, friendlyWith: ['Cats', 'Kids'] },
  { ownerEmail: 'deepika@petexchange.com', name: 'Lucy', species: 'Dog', breed: 'Shih Tzu', age: 4, gender: 'Female', size: 'Small', description: 'Sweet lap dog, hypoallergenic', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers'] },
  { ownerEmail: 'arjun@petexchange.com', name: 'Bruno', species: 'Dog', breed: 'Rottweiler', age: 6, gender: 'Male', size: 'XLarge', description: 'Gentle giant, protective of family', vaccinated: true, friendlyWith: ['Dogs', 'Kids'] },
  { ownerEmail: 'kavita@petexchange.com', name: 'Goldie', species: 'Fish', breed: 'Goldfish', age: 1, gender: 'Unknown', description: 'Two goldfish in a tank, easy care', vaccinated: false, friendlyWith: [] },
  { ownerEmail: 'kavita@petexchange.com', name: 'Mittens', species: 'Cat', breed: 'Bengal', age: 2, gender: 'Female', size: 'Medium', description: 'Active and intelligent cat', vaccinated: true, friendlyWith: ['Cats'] },
  { ownerEmail: 'pooja@petexchange.com', name: 'Tommy', species: 'Dog', breed: 'Beagle', age: 2, gender: 'Male', size: 'Medium', description: 'Playful and friendly beagle', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers'] },
  { ownerEmail: 'suresh@petexchange.com', name: 'Leo', species: 'Dog', breed: 'Labrador', age: 7, gender: 'Male', size: 'Large', description: 'Senior dog, calm and gentle', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers', 'Other Pets'] },
  { ownerEmail: 'suresh@petexchange.com', name: 'Chiku', species: 'Bird', breed: 'Parrot', age: 3, gender: 'Male', description: 'Green parrot, talks a little', vaccinated: true, friendlyWith: ['Strangers'] },
  { ownerEmail: 'neha@petexchange.com', name: 'Daisy', species: 'Dog', breed: 'Cocker Spaniel', age: 3, gender: 'Female', size: 'Medium', description: 'Beautiful spaniel, very loving', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers'] },
  { ownerEmail: 'neha@petexchange.com', name: 'Snowy', species: 'Cat', breed: 'Himalayan', age: 1, gender: 'Female', size: 'Small', description: 'White fluffy kitten, playful', vaccinated: true, friendlyWith: ['Cats', 'Kids'] },
  { ownerEmail: 'manish@petexchange.com', name: 'Sheru', species: 'Dog', breed: 'Indian Pariah', age: 4, gender: 'Male', size: 'Medium', description: 'Rescue dog, very loyal and smart', vaccinated: true, friendlyWith: ['Dogs', 'Strangers'] },
  { ownerEmail: 'ravi@petexchange.com', name: 'Ginger', species: 'Cat', breed: 'Orange Tabby', age: 1, gender: 'Female', size: 'Small', description: 'Playful kitten, loves strings', vaccinated: true, friendlyWith: ['Cats', 'Kids', 'Other Pets'] },
  { ownerEmail: 'priya@petexchange.com', name: 'Bunny', species: 'Rabbit', age: 2, gender: 'Female', description: 'Holland Lop, very cute and friendly', vaccinated: true, friendlyWith: ['Kids', 'Strangers'] },
  { ownerEmail: 'amit@petexchange.com', name: 'Nemo', species: 'Fish', breed: 'Clownfish', age: 1, gender: 'Unknown', description: 'Beautiful clownfish in planted tank', vaccinated: false, friendlyWith: [] },
  { ownerEmail: 'deepika@petexchange.com', name: 'Whiskers', species: 'Cat', breed: 'Persian', age: 5, gender: 'Male', size: 'Medium', description: 'Laid-back Persian, loves naps', vaccinated: true, friendlyWith: ['Cats'] },
  { ownerEmail: 'rohit@petexchange.com', name: 'Pluto', species: 'Dog', breed: 'Dachshund', age: 3, gender: 'Male', size: 'Small', description: 'Funny wiener dog, full of personality', vaccinated: true, friendlyWith: ['Dogs', 'Kids', 'Strangers'] }
];

const requestDescriptions = [
  'Need someone to take care of my dog while I am at work. He needs a mid-day walk and feeding. I stay in a gated community with a dog park.',
  'Going on a weekend trip and need a cat sitter. My cat is independent but needs feeding and litter cleaning once a day.',
  'My dog needs a walk every morning and evening for the next week as I have a sprained ankle. Walking distance from my apartment.',
  'Need a bird sitter for my cockatiel while I am out of town for 3 days. Just feeding and fresh water daily.',
  'Looking for someone to feed my rabbit and clean the cage while I am on a business trip for 4 days.',
  'Need grooming help for my Golden Retriever. He is due for a bath and nail trim. Will provide all supplies.',
  'My cat needs medication administered twice daily for the next 5 days. I can come to your place or you can visit mine.',
  'Need someone to watch my dog for a day while I attend a wedding. He is friendly with other dogs and kids.',
  'Looking for a vet visit companion next Tuesday. My dog gets anxious at the vet and needs someone to hold him.',
  'Need feeding and play time for my two cats this weekend. They are low maintenance but need company.',
  'My puppy needs a midday walk and play session daily for 2 weeks while my office hours change temporarily.',
  'Need a fish sitter to feed and check water parameters for my goldfish tank while I am on vacation for a week.',
  'Looking for someone to take my beagle for a run in the park. He has lots of energy and needs exercise.',
  'Need overnight boarding for my labrador for 2 nights while I travel for a family emergency.',
  'My parrot needs daily feeding, fresh water, and some out-of-cage time for 5 days. I will provide all supplies.',
  'Need a dog walker for my senior Labrador. He walks slow but enjoys short walks 3 times a day.',
  'Looking for someone to play with my cat and clean her litter box while I work late shifts this week.',
  'Need emergency pet sitting for my Pomeranian tonight. I have a family emergency and need someone ASAP.',
  'My rabbit needs to be fed and let out for exercise in a secure pen for 3 days. Can host at your place or mine.',
  'Need help walking my two dogs in the morning and evening for a week. They pull a bit on leash but are friendly.',
  'Looking for a pet sitter who can stay at my place for the weekend to watch my cat and dog.',
  'Need someone to administer insulin shots to my diabetic cat while I am away for 2 days. Training provided.',
  'My energetic beagle needs a running partner. Looking for someone who can take him for a 30 min run daily.',
  'Need boarding for my parrot while my apartment undergoes pest control for 2 days. Can provide cage and food.',
  'Looking for help socializing my rescue dog. Need someone patient to take him on calm walks and give treats.',
  'Need someone to check on my fish tank and feed the fish while I am away for the weekend.',
  'My Persian cat needs daily brushing and feeding for a week. She is very low maintenance but likes routine.',
  'Need urgent care for my dog tonight. Vet said he needs monitoring after a minor procedure. Will pay in baking!',
  'Looking for a grooming exchange. I can groom your dog if you can groom mine! I have professional tools.',
  'Need a companion for my vet visit next Friday. My cat gets very stressed and needs a calming presence.'
];

const offerMessages = [
  'I have a dog of my own and plenty of experience with pet sitting. I live nearby and can easily check on your pet. I am available on the dates mentioned and can provide references from my previous exchanges.',
  'I am a lifelong pet lover with experience in caring for dogs, cats, and birds. I have completed several pet sitting exchanges on this platform and have a flexible schedule. I would love to help out!',
  'Your pet looks adorable! I have experience with this breed and live just a few blocks away. I can follow all your instructions carefully and send daily updates with photos.',
  'I work from home and have a flexible schedule, so I can easily accommodate your pet care needs. I have a fenced yard and my own friendly dog for company. I have completed 5 exchanges on this platform.',
  'I understand how important it is to find reliable care for your pet. I am a verified neighbor with excellent reviews. I will treat your pet like my own and ensure all routines are followed.',
  'I have had pets my whole life and currently have a cat at home. I am comfortable with medications and special needs care. I am available on the requested dates and can visit multiple times a day.',
  'Your pet sounds lovely! I live in the same neighbourhood and can easily stop by. I am a trusted member with several completed exchanges and happy to provide references.',
  'I am an experienced pet sitter who has cared for dogs, cats, birds, and rabbits. I am available for the full duration and can stay at your place if needed. I have all 5-star reviews!',
  'I would love to take care of your pet! I have a large apartment that is pet-safe and I work from home. Your pet will get constant attention and care. I am verified and trusted.',
  'I have experience with senior pets and medical needs. I can administer medications and provide the gentle care your pet needs. I am available and live nearby.',
  'I am a morning person and love walking dogs! Your dog would get a great walk every morning with plenty of play time. I have flexible timing and can accommodate your schedule.',
  'I have been a pet owner for 10+ years and have successfully completed many exchanges here. I understand the responsibility and will ensure your pet is safe, happy, and well-cared for.',
  'Your request caught my attention because I have the same breed at home! I know exactly what they need and how to keep them happy. Would love to help out a fellow pet parent.',
  'I live close by and have a car in case of emergencies. I am home most of the day and can provide round-the-clock care. Your pet will be in great hands!',
  'I am a verified neighbor with a trust score of 85+. I have experience with both dogs and cats and can handle special needs. Looking forward to helping you and your pet!'
];

const reviewComments = [
  'Wonderful pet sitter! My dog was so happy and well cared for. Highly recommend!',
  'Great experience! Very reliable and communicated well throughout the exchange.',
  'Fantastic care for my cat. Sent daily photos and updates. Will definitely exchange again!',
  'Very responsible and loving with my pet. Came exactly on time every day.',
  'Excellent pet care! My rabbit was happy and healthy when I returned. Thank you!',
  'Amazing service! My dog loved their walks and playtime. Very trustworthy person.',
  'Cannot recommend enough! Professional, caring, and great with communication.',
  'Took excellent care of my senior dog. Administered medications perfectly.',
  'Wonderful experience! My cats were well fed and very relaxed when I came home.',
  'Super reliable and friendly. My parrot was happy and well cared for.',
  'Great pet sitter! Very attentive to my pets needs and followed all instructions perfectly.',
  'Lovely person who clearly loves animals. My dog was sad to leave!',
  'Excellent care provided. Very professional and great with communication throughout.',
  'My fish were well fed and the tank was clean. Perfect care, thank you!',
  'Outstanding pet sitting! Went above and beyond with daily updates and photos.',
  'Very kind and patient with my anxious rescue dog. Made great progress during walks.',
  'Fantastic experience! My cat who usually hides came out for them. Amazing!',
  'Reliable, punctual, and loving care. My pets were in the best hands.',
  'Excellent communication and care. Provided updates twice daily without fail.',
  'Would trust them with my pets anytime! Very responsible and caring individual.'
];

const notificationData = [
  { type: 'NEW_OFFER', title: 'New Offer Received', message: 'Amit offered to take care of Max during your trip.' },
  { type: 'OFFER_ACCEPTED', title: 'Offer Accepted!', message: 'Your offer to care for Charlie has been accepted!' },
  { type: 'EXCHANGE_COMPLETED', title: 'Exchange Completed', message: 'Your exchange with Sneha has been completed. Leave a review!' },
  { type: 'BADGE_AWARDED', title: 'New Badge!', message: 'Congratulations! You earned the Trusted Neighbor badge.' },
  { type: 'NEW_REVIEW', title: 'New Review', message: 'You received a 5-star review from Priya!' },
  { type: 'OFFER_DECLINED', title: 'Offer Declined', message: 'Your offer for a pet sitting request was declined.' },
  { type: 'REQUEST_CANCELLED', title: 'Request Cancelled', message: 'A request you offered on has been cancelled.' },
  { type: 'NEW_OFFER', title: 'New Offer Received', message: 'Sneha offered to help with your dog walking request.' },
  { type: 'OFFER_ACCEPTED', title: 'Offer Accepted!', message: 'Your offer to help with cat sitting is accepted!' },
  { type: 'EXCHANGE_COMPLETED', title: 'Exchange Completed', message: 'Exchange completed! Please share your experience.' },
  { type: 'BADGE_AWARDED', title: 'New Badge!', message: 'You earned the First Exchange badge!' },
  { type: 'NEW_REVIEW', title: 'New Review Received', message: 'Check out your latest 5-star review!' },
  { type: 'OFFER_ACCEPTED', title: 'Offer Accepted!', message: 'Ravi accepted your offer for dog walking.' },
  { type: 'EXCHANGE_COMPLETED', title: 'Exchange Done!', message: 'Your pet care exchange is marked complete.' },
  { type: 'NEW_OFFER', title: 'New Offer', message: 'Vikram offered to help with your request.' }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    console.log('Clearing existing data...');
    await Promise.all([
      Notification.deleteMany({}),
      Review.deleteMany({}),
      Offer.deleteMany({}),
      CareRequest.deleteMany({}),
      Pet.deleteMany({}),
      RefreshToken.deleteMany({}),
      User.deleteMany({})
    ]);
    console.log('All collections cleared');

    console.log('Creating users...');
    const users = [];
    for (const u of usersData) {
      const user = await User.create({ ...u, badges: ['New Member'] });
      if (u.isEmailVerified && !user.badges.includes('Email Verified')) {
        user.badges.push('Email Verified');
        await user.save({ validateBeforeSave: false });
      }
      users.push(user);
    }
    console.log(`${users.length} users created`);

    const userByEmail = {};
    users.forEach(u => { userByEmail[u.email] = u; });

    console.log('Creating pets...');
    const pets = [];
    for (const p of petsData) {
      const owner = userByEmail[p.ownerEmail];
      if (owner) {
        const pet = await Pet.create({ ...p, ownerId: owner._id });
        pets.push(pet);
      }
    }
    console.log(`${pets.length} pets created`);

    const petByOwner = {};
    pets.forEach(p => {
      const oid = p.ownerId.toString();
      if (!petByOwner[oid]) petByOwner[oid] = [];
      petByOwner[oid].push(p);
    });

    console.log('Creating care requests...');
    const requests = [];
    const ownerIds = users.filter(u => u.role !== 'admin');
    let descIndex = 0;

    for (let i = 0; i < 30; i++) {
      const owner = ownerIds[i % ownerIds.length];
      const ownerPets = petByOwner[owner._id.toString()] || [];

      if (ownerPets.length === 0) continue;

      const pet = ownerPets[i % ownerPets.length];
      const startDate = new Date();
      startDate.setDate(startDate.getDate() + Math.floor(Math.random() * 14));
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + Math.floor(Math.random() * 5) + 1);

      const careTypes = ['Pet Sitting', 'Dog Walking', 'Feeding', 'Grooming', 'Boarding'];
      const selectedTypes = [careTypes[Math.floor(Math.random() * careTypes.length)]];
      if (Math.random() > 0.7) selectedTypes.push(careTypes[Math.floor(Math.random() * careTypes.length)]);

      let status = 'Open';
      if (i < 5) status = 'In Progress';
      else if (i >= 5 && i < 25) status = 'Completed';
      else if (i === 28) status = 'Cancelled';
      else if (i === 29) status = 'Expired';

      if (startDate < new Date() && status === 'Open') {
        status = 'Expired';
      }

      const reqData = {
        posterId: owner._id,
        petId: pet._id,
        careType: selectedTypes,
        startDate,
        endDate,
        description: requestDescriptions[descIndex % requestDescriptions.length],
        exchangeType: ['Favor', 'Skill Exchange', 'Both'][Math.floor(Math.random() * 3)],
        whatIOffer: 'I can bake delicious treats, help with gardening, or offer tutoring in exchange.',
        urgency: ['Normal', 'Urgent', 'Emergency'][Math.floor(Math.random() * 3)],
        status,
        city: owner.city,
        neighbourhood: owner.neighbourhood
      };

      const request = await CareRequest.create(reqData);
      requests.push(request);
      descIndex++;
    }
    console.log(`${requests.length} care requests created`);

    console.log('Creating offers...');
    const offers = [];
    const openOrProgressRequests = requests.filter(r => ['Open', 'In Progress', 'Completed'].includes(r.status));

    for (const req of openOrProgressRequests) {
      const potentialOfferers = ownerIds.filter(
        u => u._id.toString() !== req.posterId.toString()
      );

      const numOffers = Math.min(potentialOfferers.length, Math.floor(Math.random() * 3) + 1);
      for (let j = 0; j < numOffers; j++) {
        const offerer = potentialOfferers[j];
        const msg = offerMessages[Math.floor(Math.random() * offerMessages.length)];

        let status = 'Pending';
        if (req.status === 'In Progress' && j === 0) status = 'Accepted';
        else if (req.status === 'Completed' && j === 0) status = 'Accepted';
        else if (req.status === 'Completed' && j > 0) status = 'Declined';

        try {
          const offer = await Offer.create({
            requestId: req._id,
            offererId: offerer._id,
            message: msg,
            status
          });
          offers.push(offer);

          if (status === 'Accepted') {
            req.acceptedOffer = offer._id;
            if (req.status === 'Open') req.status = 'In Progress';
            await req.save();
          }
        } catch (e) {
          // skip duplicate offers
        }
      }
    }
    console.log(`${offers.length} offers created`);

    console.log('Creating reviews for completed exchanges...');
    const completedRequests = requests.filter(r => r.status === 'Completed');
    let reviewCount = 0;

    for (const req of completedRequests.slice(0, 20)) {
      const offer = await Offer.findOne({ requestId: req._id, status: 'Accepted' });
      if (!offer) continue;

      const ownerReview = {
        exchangeId: req._id,
        reviewerId: req.posterId,
        revieweeId: offer.offererId,
        rating: Math.floor(Math.random() * 2) + 4,
        comment: reviewComments[reviewCount % reviewComments.length],
        roleOfReviewer: 'Poster'
      };

      const caretakerReview = {
        exchangeId: req._id,
        reviewerId: offer.offererId,
        revieweeId: req.posterId,
        rating: Math.floor(Math.random() * 2) + 4,
        comment: reviewComments[(reviewCount + 1) % reviewComments.length],
        roleOfReviewer: 'Caretaker'
      };

      try {
        await Review.create(ownerReview);
        reviewCount++;
      } catch (e) { /* skip */ }

      try {
        await Review.create(caretakerReview);
        reviewCount++;
      } catch (e) { /* skip */ }

      const poster = await User.findById(req.posterId);
      const caretaker = await User.findById(offer.offererId);
      if (poster) {
        poster.totalExchanges = (poster.totalExchanges || 0) + 1;
        await poster.save({ validateBeforeSave: false });
      }
      if (caretaker) {
        caretaker.totalExchanges = (caretaker.totalExchanges || 0) + 1;
        await caretaker.save({ validateBeforeSave: false });
      }
    }
    console.log(`${reviewCount} reviews created`);

    console.log('Recalculating trust scores and badges...');
    for (const user of users) {
      await recalculateTrustScore(user._id);
      await recalculateAvgRating(user._id);
      await checkAndAwardBadges(user._id);
    }
    console.log('Trust scores and badges updated');

    console.log('Creating notifications...');
    let notifCount = 0;
    for (let i = 0; i < notificationData.length; i++) {
      const nd = notificationData[i];
      const targetUser = ownerIds[i % ownerIds.length];
      await Notification.create({
        userId: targetUser._id,
        type: nd.type,
        title: nd.title,
        message: nd.message,
        relatedId: targetUser._id,
        relatedType: 'CareRequest',
        isRead: Math.random() > 0.5
      });
      notifCount++;
    }
    console.log(`${notifCount} notifications created`);

    console.log('');
    console.log('=== SEED COMPLETE ===');
    console.log('Admin: admin@petexchange.com / Admin@123');
    console.log('Owner 1: ravi@petexchange.com / User@123');
    console.log('Owner 2: priya@petexchange.com / User@123');
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
