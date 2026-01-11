'use client';

import { Box, Button, Container, Flex, Heading, Text, VStack, useToast, Modal, ModalOverlay, ModalContent, ModalBody, ModalCloseButton, useDisclosure } from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import { seedFoodItems, clearFoodItems } from '@/lib/seed';
import FoodList from '@/components/FoodList/FoodList'; // Import FoodList
import MealPlanner from '@/components/MealPlanner/MealPlanner'; // Import MealPlanner
import Onboarding from '@/components/Onboarding/Onboarding'; 
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { useEffect, useState } from 'react';
import { FoodItem, UserProfile } from '@/types';
import { addDoc, collection, serverTimestamp, doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { SettingsIcon } from '@chakra-ui/icons';

import { Suspense } from 'react';

function HomeContent() {
  const { user, signIn, signOut, isAdmin, loading } = useAuth();
  const toast = useToast();

  const [activeItem, setActiveItem] = useState<FoodItem | null>(null);
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const dateParam = searchParams.get('date');
    return dateParam ? new Date(dateParam) : new Date();
  });
  
  const handleDateChange = (date: Date) => {
    setSelectedDate(date);
    const params = new URLSearchParams(searchParams.toString());
    params.set('date', date.toISOString().split('T')[0]);
    window.history.pushState(null, '', `?${params.toString()}`);
  };

  const [isEditingUnlocked, setIsEditingUnlocked] = useState(false);
  
  // Reset unlock when date changes
  useEffect(() => {
      setIsEditingUnlocked(false);
  }, [selectedDate]);
  
  const [isMounted, setIsMounted] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const { isOpen: isProfileOpen, onOpen: onProfileOpen, onClose: onProfileClose } = useDisclosure();

  useEffect (() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!user || !db) {
        setProfileLoading(false);
        return;
    }

    setProfileLoading(true);
    const docRef = doc(db, `users/${user.uid}`);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
        } else {
            setUserProfile(null);
        }
        setProfileLoading(false);
    }, (error) => {
        console.error("Error fetching profile", error);
        setProfileLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleProfileComplete = () => {
    if (user && db) {
        // Refresh profile
        getDoc(doc(db, `users/${user.uid}`)).then(docSnap => {
            if (docSnap.exists()) {
                setUserProfile(docSnap.data() as UserProfile);
            }
        });
    }
    onProfileClose();
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleSeed = async () => {
    try {
      await seedFoodItems();
      toast({
        title: "Data Seeded",
        status: "success",
        duration: 3000,
      });
    } catch (error) {
      toast({
         title: "Error seeding data",
         status: "error",
         duration: 3000
      });
    }
  }


  const handleReset = async () => {
    if (!confirm("Are you sure you want to delete all food items and re-seed? This cannot be undone.")) return;
    
    try {
      await clearFoodItems();
      await seedFoodItems();
      toast({
        title: "Database Reset",
        description: "All food items cleared and re-seeded.",
        status: "success",
        duration: 3000,
      });
    } catch (error) {
      console.error(error);
      toast({
         title: "Error resetting data",
         status: "error",
         duration: 3000
      });
    }
  };
  const handleDragStart = (event: DragStartEvent) => {
    if (event.active.data.current) {
        setActiveItem(event.active.data.current as FoodItem);
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    // Check lock state
    const isPastDate = (() => {
        const today = new Date();
        today.setHours(0,0,0,0);
        const current = new Date(selectedDate);
        current.setHours(0,0,0,0);
        return current < today;
    })();
    const isLocked = isPastDate && !isEditingUnlocked;

    if (isLocked) {
         toast({
            title: "Diet is Locked",
            description: "Unlock to add items to past dates.",
            status: "warning",
            duration: 2000
         });
         setActiveItem(null);
         return;
    }

    setActiveItem(null);
    const { active, over } = event;

    if (!over) return;

    // Check if dropped on the diet builder area (or sortable list items inside it)
    // The Meal Planner droppable id is 'diet-builder-droppable'
    // But SortableContext items might be the target. 
    // We basically care if it landed in the right panel.
    // For now, let's assume if it dropped over *anything* in the right panel we add it, 
    // OR strictly the main container.
    // Since we are adding NEW items, we just need to know if the target accepts new items.
    
    // Simplification: Meal Planner makes the whole area droppable.
    // If we drop on top of an existing sortable item, it also counts.
    
    // Note: If we are reordering (sorting) within the list, 'active' type will be 'sortable'.
    // If dragging from left, 'active' type is 'food'.
    
    const type = active.data.current?.type;
    
    // Determine the target meal
    let targetMeal = 'other'; // Default
    
    // Check if we dropped over a Meal Section container
    if (over.data.current?.type === 'meal-container') {
        targetMeal = over.data.current.meal;
    } 
    // Check if we dropped over an ITEM inside a list (implies that list's meal)
    // dnd-kit normally propagates 'data' from useSortable if set, but we usually set just id.
    // If not, we might need to lookup. But since the item is visually inside the container, 
    // the simpler way is to check the container.
    // However, if dropped ON TOP of an item, 'over' is the item.
    // To solve this, we can rely on `over.data.current.sortable.containerId` usually matching `meal-breakfast`. 
    // Or we can just ensure Meal Planner items have data that points to their meal.
    else if (over.data.current?.sortable?.containerId) {
        // ID format in MealSection is `meal-${section.id}`
        const containerId = over.data.current.sortable.containerId;
        if (containerId.startsWith('meal-')) {
            targetMeal = containerId.replace('meal-', '');
        }
    }


    if (type === 'food' && user) {
        // Add new item
        const foodItem = active.data.current as any; // Cast to any because we enriched it in dragging
        
        if (!db) {
            console.error("Firestore not initialized");
            toast({
                title: "Database Error",
                description: "Firestore not initialized.",
                status: "error",
                duration: 3000,
            });
            return;
        }

        try {
            await addDoc(collection(db, `users/${user.uid}/dietEntries`), {
                originalId: foodItem.id,
                name: foodItem.name,
                quantity: foodItem.defaultQuantity,
                unit: foodItem.defaultUnit,

                protein: foodItem.defaultProtein,
                calories: foodItem.defaultCalories,
                // Use selectedDate and set time to current time or just keep date? 
                // Requirement: "Add to specific past/future dates"
                // Let's use the selected date but keep current time for ordering if it's today, otherwise default to noon?
                // Simpler: Just use selectedDate timestamp + current time offset if today, or just noon for others?
                // Best for ordering: If today, use Date.now(). If past/future, use selectedDate with current time?
                // Creating a new date from selectedDate
                createdAt: (() => {
                    const now = new Date();
                    const entryDate = new Date(selectedDate);
                    // Preserve time if it's today
                    if (entryDate.toDateString() === now.toDateString()) {
                        return now.getTime();
                    }
                    // Otherwise append current time to the selected date to keep relative ordering?
                    // Or just set to end of day? user won't care about time much.
                    // Let's just set hours to current hours to keep relative ordering if they add multiple items
                    entryDate.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
                    return entryDate.getTime();
                })(),
                meal: targetMeal,
                portions: foodItem.portions
            });
            toast({
                title: `Added to ${targetMeal}`,
                status: "success",
                duration: 1000,
            });
        } catch (e) {
            console.error("Error adding to diet", e);
            toast({
                title: "Error adding item",
                status: "error",
            });
        }
    } else if (type === 'diet-entry' && user && db) {
        const entryId = active.id as string;
        const currentMeal = active.data.current?.meal;

        if (currentMeal !== targetMeal) {
             try {
                 // Update the meal field
                 // Note: We might want to update createdAt logic if we want it to go to bottom? 
                 // But Firestore query is orderBy 'createdAt'. 
                 // If we just change 'meal', it will stay in 'createdAt' order relative to others in that meal.
                 await updateDoc(doc(db, `users/${user.uid}/dietEntries`, entryId), {
                     meal: targetMeal
                 });
             } catch (e) {
                 console.error("Error moving entry", e);
                 toast({
                    title: "Error moving item",
                    status: "error",
                 });
             }
        }
    }
    
    // TODO: Handle reordering if needed (Sortable logic)
    // For now, sorting is visual in Meal Planner but persisting order needs an 'order' field update.
  }

  if (loading || profileLoading) {
    return <Flex height="100vh" align="center" justify="center">Loading...</Flex>;
  }

  if (!user) {
    return (
      <Flex height="100vh" align="center" justify="center" direction="column" gap={4}>
        <Heading>Meal Planner Login</Heading>
        <Button onClick={signIn} colorScheme="blue">Sign in with Google</Button>
      </Flex>
    );
  }

  // If user is logged in but has no profile or onboarding not complete -> Show Onboarding
  if (!userProfile || !userProfile.isOnboardingComplete) {
      return (
          <Box h="100vh" bg="gray.50" py={10}>
             <Onboarding onComplete={() => handleProfileComplete()} initialData={userProfile || undefined} />
          </Box>
      );
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <Container maxW="container.xl" h="100vh" py={4} display="flex" flexDirection="column">
        <Flex justify="space-between" align="center" mb={4}>
            <Heading size="lg">Meal Planner</Heading>
            <Flex align="center" gap={4}>
            
            <Button size="xs" onClick={onProfileOpen} leftIcon={<SettingsIcon />}>
                Edit Profile
            </Button>
            
            <Text fontSize="sm">{user.email}</Text>
            {isAdmin && (
                <>
                    <Button size="xs" onClick={handleSeed} colorScheme="purple">Seed Data</Button>
                    <Button size="xs" onClick={handleReset} colorScheme="red" ml={2}>Reset DB</Button>
                </>
            )}
            <Button size="xs" onClick={signOut} variant="outline">Sign Out</Button>
            </Flex>
        </Flex>

        <Flex gap={4} flex={1} overflow="hidden">
            <Box flex={1} bg="gray.50" p={4} borderRadius="md" overflow="hidden">
                 <FoodList />
            </Box>
            <Box flex={1} bg="white" p={4} borderRadius="md" border="1px" borderColor="gray.200" overflow="hidden">
                 {isMounted && <MealPlanner 
                    selectedDate={selectedDate} 
                    onDateChange={handleDateChange} 
                    userProfile={userProfile} 
                    isEditingUnlocked={isEditingUnlocked}
                    onUnlockChange={setIsEditingUnlocked}
                 />}
            </Box>
        </Flex>
        
        <DragOverlay>
            {activeItem ? (
                <Box p={2} bg="white" boxShadow="lg" borderRadius="md" width="200px">
                    <Text fontWeight="bold">{activeItem.name}</Text>
                </Box>
            ) : null}
        </DragOverlay>

        {/* Edit Profile Modal */}
        <Modal isOpen={isProfileOpen} onClose={onProfileClose} size="lg">
            <ModalOverlay />
            <ModalContent>
                <ModalCloseButton />
                <ModalBody py={6}>
                    <Onboarding onComplete={handleProfileComplete} initialData={userProfile} />
                </ModalBody>
            </ModalContent>
        </Modal>

        </Container>
    </DndContext>
  );
}

export default function Home() {
    return (
        <Suspense fallback={<Flex height="100vh" align="center" justify="center">Loading...</Flex>}>
            <HomeContent />
        </Suspense>
    );
}
