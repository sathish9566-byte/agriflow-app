
export interface CropStage {
  name: string;
  duration: string; // e.g., "1-20 Days"
  description: string;
  waterRequirement: string; // e.g., "High", "Moderate"
  management: string;
}

export interface IrrigationStep {
  stage: string;
  method: string;
  frequency: string;
  tips: string;
}

export interface CropData {
  id: string;
  name: string;
  category: string;
  stages: CropStage[];
  irrigationSchedule: IrrigationStep[];
  specialManagement: string[];
  source: string;
}

export const CROP_CATEGORIES = [
  "Cereals", "Millets", "Pulses", "Oilseeds", "Fiber Crops", "Sugar Crops", 
  "Narcotics", "Forage/Fodder", "Green Manure", "Horticultural - Fruits", 
  "Horticultural - Vegetables", "Horticultural - Flowers", "Plantation", 
  "Spices", "Medicinal", "Aromatic"
];

export const CROP_DATABASE: Record<string, string[]> = {
  "Cereals": ["Rice", "Wheat", "Maize (Corn)", "Barley", "Oats", "Rye", "Triticale"],
  "Millets": ["Sorghum (Jowar)", "Pearl Millet (Bajra)", "Finger Millet (Ragi)", "Foxtail Millet", "Little Millet", "Kodo Millet", "Proso Millet", "Barnyard Millet"],
  "Pulses": ["Chickpea (Bengal Gram)", "Pigeon Pea (Red Gram)", "Black Gram", "Green Gram", "Lentil", "Field Pea", "Cowpea", "Horse Gram", "French Bean (Rajma)", "Soybean"],
  "Oilseeds": ["Groundnut", "Mustard", "Rapeseed", "Sunflower", "Sesame", "Safflower", "Niger", "Castor", "Linseed", "Soybean"],
  "Fiber Crops": ["Cotton", "Jute", "Mesta", "Sunnhemp", "Flax", "Agave", "Sisal"],
  "Sugar Crops": ["Sugarcane", "Sugar beet"],
  "Narcotics": ["Tobacco", "Opium poppy", "Cannabis"],
  "Forage/Fodder": ["Berseem", "Lucerne (Alfalfa)", "Napier grass", "Guinea grass", "Oat fodder", "Sorghum fodder", "Maize fodder", "Stylo"],
  "Green Manure": ["Sunnhemp", "Dhaincha", "Cluster bean", "Wild indigo"],
  "Horticultural - Fruits": ["Mango", "Banana", "Citrus (Lemon/Orange)", "Papaya", "Guava", "Sapota", "Grape", "Pineapple", "Pomegranate", "Apple", "Pear", "Peach", "Plum", "Apricot", "Litchi", "Jackfruit", "Custard apple", "Avocado", "Dragon fruit", "Strawberry", "Walnut", "Almond", "Cashew"],
  "Horticultural - Vegetables": ["Tomato", "Brinjal", "Chilli", "Potato", "Cabbage", "Cauliflower", "Broccoli", "Knol-khol", "Onion", "Garlic", "Okra (Bhendi)", "Carrot", "Radish", "Beetroot", "Sweet potato", "Tapioca", "Yam", "Pumpkin", "Cucumber", "Bitter gourd", "Bottle gourd", "Snake gourd", "Ridge gourd", "Watermelon", "Muskmelon", "Spinach", "Amaranthus", "Fenugreek", "Cluster bean", "Lablab", "Peas"],
  "Horticultural - Flowers": ["Rose", "Jasmine", "Marigold", "Chrysanthemum", "Hibiscus", "Crossandra", "Gerbera", "Carnation", "Orchid", "Anthurium", "Gladiolus", "Tuberose", "Tulip", "Lotus", "Lily"],
  "Plantation": ["Coconut", "Arecanut", "Tea", "Coffee", "Rubber", "Cocoa", "Oil palm"],
  "Spices": ["Black pepper", "Cardamom", "Turmeric", "Ginger", "Cinnamon", "Clove", "Nutmeg", "Coriander", "Cumin", "Fennel", "Fenugreek", "Tamarind"],
  "Medicinal": ["Ashwagandha", "Aloe Vera", "Senna", "Periwinkle", "Isabgol", "Neem", "Tulsi", "Sarpagandha", "Stevia"],
  "Aromatic": ["Lemon grass", "Citronella", "Palmarosa", "Mint", "Vetiver", "Patchouli", "Sandalwood"]
};

// Detailed data for key crops (Sample for the AI to use as a template)
export const DETAILED_CROP_DATA: Record<string, CropData> = {
  "Rice": {
    id: "rice",
    name: "Rice",
    category: "Cereals",
    stages: [
      { name: "Nursery", duration: "1-25 Days", description: "Seedling growth in nursery beds.", waterRequirement: "High", management: "Maintain 2-3cm water level." },
      { name: "Transplanting", duration: "25-30 Days", description: "Moving seedlings to the main field.", waterRequirement: "Very High", management: "Puddling and leveling is essential." },
      { name: "Tillering", duration: "30-60 Days", description: "Formation of tillers from the base.", waterRequirement: "High", management: "Maintain 5cm water depth." },
      { name: "Panicle Initiation", duration: "60-90 Days", description: "Start of reproductive phase.", waterRequirement: "Critical", management: "Avoid any water stress." },
      { name: "Flowering", duration: "90-105 Days", description: "Pollination and grain setting.", waterRequirement: "Critical", management: "Uniform water level is vital." },
      { name: "Maturity", duration: "105-125 Days", description: "Grain hardening and drying.", waterRequirement: "Low", management: "Drain water 10 days before harvest." }
    ],
    irrigationSchedule: [
      { stage: "Sowing", method: "Flooding", frequency: "Daily", tips: "Keep soil saturated but not submerged initially." },
      { stage: "Vegetative", method: "Alternate Wetting & Drying", frequency: "Every 3-5 days", tips: "Saves 30% water without yield loss." },
      { stage: "Reproductive", method: "Continuous Submergence", frequency: "Daily", tips: "Maintain 5cm standing water." }
    ],
    specialManagement: [
      "System of Rice Intensification (SRI) for water saving.",
      "Use of Cono-weeder for aeration.",
      "Zinc sulphate application for Khaira disease prevention."
    ],
    source: "TNAU Agritech Portal / ICAR-NRRI"
  },
  "Maize (Corn)": {
    id: "maize",
    name: "Maize (Corn)",
    category: "Cereals",
    stages: [
      { name: "Germination", duration: "1-10 Days", description: "Seeds sprout and emerge.", waterRequirement: "Moderate", management: "Ensure moist seedbed." },
      { name: "Knee High", duration: "10-35 Days", description: "Rapid vegetative growth.", waterRequirement: "Moderate", management: "Inter-cultivation for weed control." },
      { name: "Tasseling", duration: "35-55 Days", description: "Male flowers emerge.", waterRequirement: "Critical", management: "Most sensitive to water stress." },
      { name: "Silking", duration: "55-70 Days", description: "Female flowers (silks) appear.", waterRequirement: "Critical", management: "Ensure adequate moisture for pollination." },
      { name: "Grain Filling", duration: "70-95 Days", description: "Nutrients move to kernels.", waterRequirement: "High", management: "Maintain soil moisture." },
      { name: "Maturity", duration: "95-110 Days", description: "Black layer formation.", waterRequirement: "Low", management: "Reduce irrigation." }
    ],
    irrigationSchedule: [
      { stage: "Establishment", method: "Furrow", frequency: "Weekly", tips: "Avoid waterlogging at seedling stage." },
      { stage: "Flowering", method: "Furrow", frequency: "Every 4-5 days", tips: "Critical period; do not skip." },
      { stage: "Maturity", method: "Furrow", frequency: "Every 10 days", tips: "Stop 15 days before harvest." }
    ],
    specialManagement: [
      "Paired row planting for better light interception.",
      "Application of Atrazine for pre-emergence weed control.",
      "Balanced NPK application with emphasis on Zinc."
    ],
    source: "ICAR-IIMR / TNAU"
  },
  "Cotton": {
    id: "cotton",
    name: "Cotton",
    category: "Fiber Crops",
    stages: [
      { name: "Seedling", duration: "1-20 Days", description: "Initial growth and leaf formation.", waterRequirement: "Low", management: "Avoid heavy irrigation." },
      { name: "Squaring", duration: "20-45 Days", description: "Formation of flower buds (squares).", waterRequirement: "Moderate", management: "Monitor for sucking pests." },
      { name: "Flowering", duration: "45-75 Days", description: "Bolls start to form.", waterRequirement: "Critical", management: "Maintain consistent moisture." },
      { name: "Boll Development", duration: "75-110 Days", description: "Bolls expand and fill.", waterRequirement: "High", management: "Avoid moisture stress to prevent boll shedding." },
      { name: "Boll Bursting", duration: "110-150 Days", description: "Bolls open to reveal fiber.", waterRequirement: "Low", management: "Stop irrigation to allow drying." }
    ],
    irrigationSchedule: [
      { stage: "Vegetative", method: "Drip/Furrow", frequency: "Every 10-12 days", tips: "Deep irrigation encourages deep roots." },
      { stage: "Peak Bloom", method: "Drip", frequency: "Every 3-4 days", tips: "Highest water demand period." },
      { stage: "Harvest", method: "None", frequency: "None", tips: "Dry weather needed for quality lint." }
    ],
    specialManagement: [
      "Topping (removal of terminal bud) at 80-90 days.",
      "Use of Pheromone traps for Pink Bollworm.",
      "Foliar spray of MgSO4 to prevent leaf reddening."
    ],
    source: "ICAR-CICR / TNAU"
  },
  "Sugarcane": {
    id: "sugarcane",
    name: "Sugarcane",
    category: "Sugar Crops",
    stages: [
      { name: "Germination", duration: "1-35 Days", description: "Buds sprout from setts.", waterRequirement: "High", management: "Maintain trash mulch for moisture." },
      { name: "Formative", duration: "35-120 Days", description: "Tillering and early growth.", waterRequirement: "Critical", management: "Frequent light irrigations." },
      { name: "Grand Growth", duration: "120-270 Days", description: "Rapid stalk elongation.", waterRequirement: "Very High", management: "Maximum water demand." },
      { name: "Maturity", duration: "270-360 Days", description: "Sugar accumulation.", waterRequirement: "Low", management: "Withhold water to increase brix." }
    ],
    irrigationSchedule: [
      { stage: "Early Stage", method: "Furrow/Drip", frequency: "Every 7-10 days", tips: "Ensure uniform wetting of ridges." },
      { stage: "Summer Months", method: "Drip", frequency: "Daily/Alternate days", tips: "Trash mulching saves 20% water." },
      { stage: "Ripening", method: "None", frequency: "None", tips: "Stop irrigation 30 days before harvest." }
    ],
    specialManagement: [
      "Pit method of planting for higher yield.",
      "Detrashing (removal of old leaves) for better aeration.",
      "Propping to prevent lodging in heavy winds."
    ],
    source: "ICAR-SBI / TNAU"
  },
  "Tomato": {
    id: "tomato",
    name: "Tomato",
    category: "Horticultural - Vegetables",
    stages: [
      { name: "Nursery", duration: "1-30 Days", description: "Seedlings in trays or beds.", waterRequirement: "Moderate", management: "Damping-off prevention." },
      { name: "Establishment", duration: "30-45 Days", description: "Post-transplant recovery.", waterRequirement: "Moderate", management: "Gap filling if needed." },
      { name: "Vegetative", duration: "45-70 Days", description: "Branching and leaf growth.", waterRequirement: "High", management: "Staking for indeterminate types." },
      { name: "Flowering & Fruiting", duration: "70-100 Days", description: "Fruit set and development.", waterRequirement: "Critical", management: "Avoid fluctuations to prevent blossom end rot." },
      { name: "Harvesting", duration: "100-140 Days", description: "Fruit ripening.", waterRequirement: "Moderate", management: "Pick at right maturity stage." }
    ],
    irrigationSchedule: [
      { stage: "Transplanting", method: "Drip", frequency: "Daily", tips: "Light irrigation for better establishment." },
      { stage: "Growth", method: "Drip", frequency: "Every 2 days", tips: "Maintain consistent soil moisture." },
      { stage: "Fruiting", method: "Drip", frequency: "Daily", tips: "Mulching helps regulate moisture." }
    ],
    specialManagement: [
      "Pruning of side suckers.",
      "Calcium nitrate spray for fruit quality.",
      "Use of yellow sticky traps for whiteflies."
    ],
    source: "ICAR-IIHR / TNAU"
  },
  "Wheat": {
    id: "wheat",
    name: "Wheat",
    category: "Cereals",
    stages: [
      { name: "CRI (Crown Root Initiation)", duration: "20-25 Days", description: "Roots start developing from the crown.", waterRequirement: "Critical", management: "Most critical stage for irrigation." },
      { name: "Tillering", duration: "25-45 Days", description: "Formation of side shoots.", waterRequirement: "High", management: "Maintain soil moisture for tiller survival." },
      { name: "Jointing", duration: "45-60 Days", description: "Stem starts to elongate.", waterRequirement: "Moderate", management: "Monitor for rust diseases." },
      { name: "Flowering", duration: "60-85 Days", description: "Pollination and fertilization.", waterRequirement: "Critical", management: "Avoid water stress for grain set." },
      { name: "Milk Stage", duration: "85-105 Days", description: "Grains are soft and milky.", waterRequirement: "High", management: "Ensure moisture for grain filling." },
      { name: "Dough Stage", duration: "105-120 Days", description: "Grains harden.", waterRequirement: "Low", management: "Reduce irrigation." }
    ],
    irrigationSchedule: [
      { stage: "CRI Stage", method: "Border Strip", frequency: "Once", tips: "Do not skip; determines yield potential." },
      { stage: "Flowering", method: "Sprinkler", frequency: "Every 10 days", tips: "Avoid heavy flooding to prevent lodging." },
      { stage: "Grain Filling", method: "Border Strip", frequency: "Once", tips: "Critical for grain weight." }
    ],
    specialManagement: [
      "Zero tillage for resource conservation.",
      "Use of Happy Seeder for straw management.",
      "Application of 2,4-D for broadleaf weed control."
    ],
    source: "ICAR-IIWBR / TNAU"
  },
  "Groundnut": {
    id: "groundnut",
    name: "Groundnut",
    category: "Oilseeds",
    stages: [
      { name: "Seedling", duration: "1-25 Days", description: "Initial growth and leaf formation.", waterRequirement: "Low", management: "Avoid excess water to prevent rot." },
      { name: "Flowering", duration: "25-45 Days", description: "Yellow flowers appear.", waterRequirement: "Critical", management: "Moisture needed for flower production." },
      { name: "Pegging", duration: "45-70 Days", description: "Pegs enter the soil to form pods.", waterRequirement: "Critical", management: "Soil must be loose and moist for pegging." },
      { name: "Pod Formation", duration: "70-100 Days", description: "Pods expand and fill.", waterRequirement: "High", management: "Maintain consistent moisture." },
      { name: "Maturity", duration: "100-120 Days", description: "Pods harden and kernels mature.", waterRequirement: "Low", management: "Stop irrigation 15 days before harvest." }
    ],
    irrigationSchedule: [
      { stage: "Pegging", method: "Sprinkler", frequency: "Every 5-7 days", tips: "Sprinkler is best for uniform soil moisture." },
      { stage: "Pod Filling", method: "Sprinkler", frequency: "Every 7-10 days", tips: "Avoid waterlogging to prevent pod rot." },
      { stage: "Harvest", method: "None", frequency: "None", tips: "Light irrigation before harvest aids pulling." }
    ],
    specialManagement: [
      "Gypsum application at 45 days for pod filling.",
      "Earthing up to facilitate pegging.",
      "Seed treatment with Trichoderma viride."
    ],
    source: "ICAR-DGR / TNAU"
  }
};

export const getGenericCropData = (name: string, category: string): CropData => {
  return {
    id: name.toLowerCase().replace(/\s+/g, '-'),
    name: name,
    category: category,
    stages: [
      { name: "Sowing/Planting", duration: "1-15 Days", description: "Initial establishment phase.", waterRequirement: "Moderate", management: "Ensure clean seedbed." },
      { name: "Vegetative Growth", duration: "15-45 Days", description: "Development of leaves and stems.", waterRequirement: "High", management: "Weeding and fertilization." },
      { name: "Reproductive Phase", duration: "45-75 Days", description: "Flowering and fruit/grain setting.", waterRequirement: "Critical", management: "Avoid moisture stress." },
      { name: "Maturity", duration: "75-100 Days", description: "Final development and ripening.", waterRequirement: "Low", management: "Prepare for harvest." }
    ],
    irrigationSchedule: [
      { stage: "Establishment", method: "Surface/Drip", frequency: "Weekly", tips: "Ensure uniform germination." },
      { stage: "Peak Growth", method: "Drip", frequency: "Every 3-5 days", tips: "Monitor soil moisture closely." },
      { stage: "Ripening", method: "None", frequency: "None", tips: "Reduce water to improve quality." }
    ],
    specialManagement: [
      "Follow TNAU/ICAR recommended spacing.",
      "Integrated Pest Management (IPM) practices.",
      "Soil testing based nutrient application."
    ],
    source: "TNAU / ICAR General Guidelines"
  };
};
