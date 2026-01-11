import {
  collection,
  doc,
  getDocs,
  query,
  where,
  addDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { FoodItem } from "@/types";

// Helper to create a single-portion item easily
const single = (
  name: string,
  q: number,
  u: string,
  p: number,
  c: number,
): Omit<FoodItem, "id"> => ({
  name,
  portions: [{ quantity: q, unit: u, protein: p, calories: c }],
});

// Initial data based on user provided list
// Now supporting multiple portions per item
const initialFoodItems: Omit<FoodItem, "id">[] = [
  single("High Protein Paneer", 100, "g", 25, 180),
  single("Boiled eggs", 1, "unit", 5, 75),
  single("Mushrooms", 100, "g", 3, 22),
  single("Yogurt", 100, "g", 10, 55),
  single("Oats", 100, "g", 12, 390),

  // Seeds - Dual units as requested
  {
    name: "Watermelon seeds",
    portions: [
      { quantity: 10, unit: "g", protein: 3, calories: 55 },
      { quantity: 2, unit: "tsp", protein: 3, calories: 55 },
    ],
  },
  {
    name: "Muskmelon seeds",
    portions: [
      { quantity: 10, unit: "g", protein: 3, calories: 50 },
      { quantity: 2, unit: "tsp", protein: 3, calories: 50 },
    ],
  },

  single("Sprouts", 100, "g", 9, 90),
  single("Milk", 200, "ml", 3, 70),
  single("Soya Chunks (Dry)", 50, "g", 26, 170),
  single("Roasted Chana", 50, "g", 11, 180),
  single("Moong Dal (Cooked)", 150, "g", 12, 160),
  single("Rajma (Cooked)", 150, "g", 13, 190),
  single("Kala Chana (Cooked)", 150, "g", 12, 200),
  single("Chicken Breast (Grilled)", 100, "g", 31, 165),
  single("Tofu", 100, "g", 8, 76),
  single("Besan Chilla", 1, "unit", 6, 120),
  single("Whey Protein", 1, "scoop", 24, 120),
  {
    name: "Peanuts",
    portions: [
      { quantity: 28, unit: "g", protein: 7, calories: 160 },
      { quantity: 1, unit: "handful", protein: 7, calories: 160 },
    ],
  },
  {
    name: "Almonds",
    portions: [
      { quantity: 28, unit: "g", protein: 6, calories: 165 },
      { quantity: 10, unit: "units", protein: 3, calories: 80 },
    ],
  },
  single("Ragi Roti", 1, "unit", 3, 110),
  single("Jowar Roti", 1, "unit", 3, 115),
  single("Dahi (Curd)", 100, "g", 3, 60),
];

export async function seedFoodItems() {
  if (!db) {
    console.error("Firestore not initialized");
    throw new Error(
      "Firestore not initialized. Check your connection or API keys.",
    );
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
        await new Promise((resolve) => setTimeout(resolve, 50));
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

  await Promise.all(batchArray.map((b) => b.commit()));
  console.log("Cleared food items database.");
}
