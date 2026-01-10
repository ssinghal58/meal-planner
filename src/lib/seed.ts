import { collection, doc, getDocs, query, where, addDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase";
import { FoodItem } from "@/types";

// Helper to create a single-portion item easily
const single = (name: string, q: number, u: string, p: number, c: number): Omit<FoodItem, 'id'> => ({
  name,
  portions: [{ quantity: q, unit: u, protein: p, calories: c }]
});

// Initial data based on user provided list
// Now supporting multiple portions per item
const initialFoodItems: Omit<FoodItem, 'id'>[] = [
  single('Paneer', 100, 'g', 16, 265),
  single('High Protein Paneer', 100, 'g', 25, 180),
  single('Rajma / Lentils', 100, 'g', 9, 125),
  single('TWT - Protein powder', 35, 'g', 26, 135),
  single('Boiled eggs', 1, 'unit', 5, 75),
  single('Mushrooms', 100, 'g', 3, 22),
  single('Moong daal', 50, 'g', 4.5, 60),
  single('Misc Veggies', 1, 'serving', 2, 50),
  single('Misc Fruits', 1, 'serving', 1, 80),
  single('Banana', 1, 'unit', 1, 100),
  single('Chickpeas boiled', 100, 'g', 9, 160),
  single('Yogurt', 100, 'g', 8, 55),
  single('Yogurt Skyr', 100, 'g', 12, 65),
  single('Kala chana boiled', 100, 'g', 9, 160),
  single('Quinoa', 40, 'g', 6.5, 150),
  single('TWT - Peanut Spread', 35, 'g', 9, 210),
  single('Curd', 100, 'g', 4, 60),
  single('Oats', 100, 'g', 12, 390),
  
  // Seeds - Dual units as requested
  {
    name: 'Watermelon seeds',
    portions: [
      { quantity: 10, unit: 'g', protein: 3, calories: 55 },
      { quantity: 2, unit: 'tsp', protein: 3, calories: 55 }
    ]
  },
  {
    name: 'Muskmelon seeds',
    portions: [
      { quantity: 10, unit: 'g', protein: 3, calories: 50 },
      { quantity: 2, unit: 'tsp', protein: 3, calories: 50 }
    ]
  },

  single('Sprouts', 100, 'g', 9, 90),
  single('Makhana', 25, 'g', 2.5, 88),
  single('Walnuts', 25, 'g', 4, 163),
  
  {
    name: 'Almonds',
    portions: [
      { quantity: 25, unit: 'g', protein: 5, calories: 144 },
      { quantity: 25, unit: 'N', protein: 5, calories: 144 }
    ]
  },
  {
    name: 'Cashew',
    portions: [
       { quantity: 25, unit: 'g', protein: 5, calories: 150 },
       { quantity: 16, unit: 'N', protein: 5, calories: 150 }
    ]
  },
  
  single('Pista', 25, 'g', 5, 140),
  single('Roasted Chana', 25, 'g', 5, 100),
  single('Vermicelli', 300, 'g cooked', 9, 350),
  single('Beetroot paneer pyaz paratha', 1, 'unit', 4, 200),
  single('Besan chill with grated Paneer', 1, 'unit', 16, 220),
  single('Sweet Potato', 250, 'g cooked', 4, 210),
  
  {
    name: 'Sweet Corn',
    portions: [
      { quantity: 100, unit: 'g cooked', protein: 3, calories: 90 },
      { quantity: 1, unit: 'unit', protein: 3, calories: 90 }
    ]
  },
  
  single('Upma', 300, 'g cooked', 7.5, 250),
  single('Baingan ka bharta', 1, 'serving', 2.5, 110),
  single('Chapati', 1, 'unit', 3, 110),
  single('Misc chicken', 100, 'g', 30, 300),
  single('Misc dinner', 1, 'serving', 10, 350),
  single('Poha', 300, 'g cooked', 6.5, 270),
  single('Milk', 200, 'ml', 3, 70),
  single('Soup', 300, 'ml', 2.5, 60),
  
  {
     name: '2x High Protein Bread',
     portions: [
         { quantity: 2, unit: 'slices', protein: 10.5, calories: 135 },
         { quantity: 54, unit: 'g', protein: 10.5, calories: 135 }
     ]
  },

  single('TWT - Peant butter Choco', 35, 'g', 6.0, 200),
  single('Paneer pyaz paratha', 1, 'unit', 4, 200),
  single('Cucumber', 150, 'g', 1, 25),
  single('Carrot', 50, 'g', 0.5, 20),
  single('Egg (Whole)', 1, 'pcs', 6, 70),
  single('Egg (White)', 1, 'pcs', 3.6, 17),
];

export async function seedFoodItems() {
  if (!db) {
    console.error("Firestore not initialized");
    throw new Error("Firestore not initialized. Check your connection or API keys.");
  }
  
  const collectionRef = collection(db, "foodItems");
  let addedCount = 0;

  for (const item of initialFoodItems) {
      // Check if item with this name already exists to prevent duplicates
      const q = query(collectionRef, where("name", "==", item.name));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
          try {
              await addDoc(collectionRef, item);
              addedCount++;
              // Small delay to allow Firestore to handle requests
              await new Promise(resolve => setTimeout(resolve, 50));
          } catch (e) {
              console.error(`Error adding ${item.name}:`, e);
          }
      }
  }

  if (addedCount > 0) {
      console.log(`Seeded ${addedCount} new food items.`);
      // alert(`Seeded ${addedCount} new food items.`); // Removed alert to rely on toast in UI
  } else {
      console.log("No new items to seed. Database is up to date.");
      // alert("No new items to seed. Database is up to date."); // Removed alert
  }
}

export async function clearFoodItems() {
  const firestore = db;
  if (!firestore) return;
  
  const collectionRef = collection(firestore, "foodItems");
  const snapshot = await getDocs(collectionRef);
  
  if (snapshot.empty) return;
  
  // Batch delete
  const batchArray: ReturnType<typeof writeBatch>[] = [];
  batchArray.push(writeBatch(firestore));
  let operationCounter = 0;
  let batchIndex = 0;

  snapshot.docs.forEach((doc) => {
      batchArray[batchIndex].delete(doc.ref);
      operationCounter++;

      if (operationCounter === 499) {
          batchArray.push(writeBatch(firestore));
          batchIndex++;
          operationCounter = 0;
      }
  });

  await Promise.all(batchArray.map(b => b.commit()));
  console.log("Cleared food items database.");
}
