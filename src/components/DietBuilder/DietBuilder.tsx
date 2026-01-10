'use client';

import { 
  Box, 
  Text, 
  VStack, 
  HStack, 
  Input, 
  IconButton,
  NumberInput, 
  NumberInputField, 
  Card, 
  CardBody,
  Divider,
  Textarea,
  Stat,
  StatLabel,
  StatNumber,
  Flex,
  useToast,
  Tooltip,
  Icon,
  StatGroup,
  Collapse,
  Badge,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Select,
  Button
} from '@chakra-ui/react';
import { DeleteIcon, ChevronLeftIcon, ChevronRightIcon, InfoIcon, EditIcon, LockIcon, UnlockIcon, CopyIcon, CalendarIcon } from '@chakra-ui/icons';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DietEntry, UserProfile } from '@/types';
import { useEffect, useState } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc, query, where, writeBatch, orderBy, setDoc, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';

function DietEntryCard({ entry, onUpdate, onDelete, isLocked }: { 
  entry: DietEntry, 
  onUpdate: (id: string, data: Partial<DietEntry>) => void,
  onDelete: (id: string) => void,
  isLocked?: boolean
}) {
   const {attributes, listeners, setNodeRef, transform, transition} = useSortable({
     id: entry.id!, 
     data: { type: 'diet-entry', ...entry },
     disabled: isLocked
   });
   const [isExpanded, setIsExpanded] = useState(false);
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const [quantityInput, setQuantityInput] = useState(entry.quantity.toString());

  useEffect(() => {
    setQuantityInput(entry.quantity.toString());
  }, [entry.quantity]);

  const handleQuantityBlur = () => {
    const val = parseFloat(quantityInput) || 0;
    if (val !== entry.quantity) {
      onUpdate(entry.id!, { quantity: val });
    }
  };

  return (
    <Card 
      ref={setNodeRef} 
      style={style} 
      mb={2} 
      variant="filled" 
      bg="white" 
      border="1px" 
      borderColor="gray.200"
    >
      <CardBody p={3}>
        <HStack align="start" spacing={4}>
          <Box {...attributes} {...listeners} cursor="grab" flex={1}>
             <Text fontWeight="bold">
                 {entry.name}
                 {entry.preparation ? <Text as="span" fontWeight="normal" color="gray.600" ml={1}>({entry.preparation})</Text> : null}
             </Text>
             <Text fontSize="xs" color="gray.500">{entry.quantity} {entry.unit} | {entry.calories.toFixed(1)} kcal | {entry.protein.toFixed(1)}g Protein</Text>
          </Box>
          <HStack spacing={1}>
            {!isLocked && (
            <>
                <IconButton 
                    aria-label="Edit" 
                    icon={<EditIcon />} 
                    size="xs" 
                    variant={isExpanded ? "solid" : "ghost"}
                    colorScheme="blue"
                    onClick={() => setIsExpanded(!isExpanded)}
                />
                <IconButton 
                    aria-label="Delete" 
                    icon={<DeleteIcon />} 
                    size="xs" 
                    colorScheme="red" 
                    variant="ghost" 
                    onClick={() => onDelete(entry.id!)}
                />
            </>
            )}
          </HStack>
        </HStack>
        
        <Collapse in={isExpanded} animateOpacity>
            <Divider my={2} />
            
            <VStack align="stretch" spacing={2}>
           {entry.portions && entry.portions.length > 1 && (
             <Box mb={1}>
                <Text fontSize="xs" mb={1}>Choose Portion</Text>
                <Select 
                    size="sm" 
                    bg="white" 
                    onChange={(e) => {
                        const idx = parseInt(e.target.value);
                        if (isNaN(idx)) return;
                        const p = entry.portions![idx];
                        onUpdate(entry.id!, {
                            quantity: p.quantity,
                            unit: p.unit,
                            protein: p.protein,
                            calories: p.calories
                        });
                    }}
                    placeholder="Select a predefined portion"
                >
                    {entry.portions.map((p, i) => (
                        <option key={i} value={i}>{p.quantity} {p.unit} ({p.protein}g P, {p.calories} kcal)</option>
                    ))}
                </Select>
             </Box>
           )}
           <HStack spacing={2}>
              <Box flex={1.5}>
                 <Text fontSize="xs" mb={1}>Quantity</Text>
                 <NumberInput 
                    size="sm" 
                    value={quantityInput} 
                    onChange={(val) => setQuantityInput(val)} 
                    onBlur={handleQuantityBlur}
                    step={0.5}
                    min={0}
                 >
                    <NumberInputField bg="white" />
                 </NumberInput>
              </Box>
              <Box flex={1}>
                 <Text fontSize="xs" mb={1}>Unit</Text>
                 <Input 
                   size="sm" 
                   value={entry.unit} 
                   onChange={(e) => onUpdate(entry.id!, { unit: e.target.value })}
                   bg="white"
                 />
              </Box>
           </HStack>

           <HStack spacing={2}>
              <Box flex={1}>
                <Text fontSize="xs" mb={1}>Protein (g)</Text>
                 <NumberInput size="sm" value={entry.protein || 0} onChange={(_, v) => onUpdate(entry.id!, { protein: isNaN(v) ? 0 : v })} precision={1}>
                    <NumberInputField bg="white" />
                 </NumberInput>
              </Box>
              <Box flex={1}>
                <Text fontSize="xs" mb={1}>Calories (kcal)</Text>
                 <NumberInput size="sm" value={entry.calories || 0} onChange={(_, v) => onUpdate(entry.id!, { calories: isNaN(v) ? 0 : v })} precision={0}>
                    <NumberInputField bg="white" />
                 </NumberInput>
              </Box>
           </HStack>

           <Box>
                <Text fontSize="xs" mb={1}>Preparation/Notes</Text>
                 <Input 
                   size="sm" 
                   placeholder="e.g. Grilled, 2 slices support" 
                   value={entry.preparation || ''} 
                   onChange={(e) => onUpdate(entry.id!, { preparation: e.target.value })}
                   bg="white"
                 />
           </Box>
        </VStack>
        </Collapse>

      </CardBody>
    </Card>
  );
}

const MEAL_SECTIONS = [
  { id: 'breakfast', label: 'Breakfast', time: '10:30am' },
  { id: 'snacks_1', label: 'Snacks', time: '1pm' },
  { id: 'lunch', label: 'Lunch', time: '2:30pm' },
  { id: 'evening', label: 'Evening', dynamicEveningTime: true },
  { id: 'protein_powder', label: 'Protein powder', dynamicProteinPowderTime: true },
  { id: 'dinner', label: 'Dinner', time: '7:30pm' },
  { id: 'other', label: 'Other', time: '' },
];

function getEveningTime(date: Date): string {
  const day = date.getDay(); // 0 is Sunday, 1 is Monday...
  switch (day) {
    case 1: return '6:00 pm'; // Monday
    case 2: return '4:00 pm'; // Tuesday
    case 3: return '6:00 pm'; // Wednesday
    case 4: return '4:30 pm'; // Thursday
    case 5: return '5:00 pm'; // Friday
    case 6: return '4:00 pm'; // Saturday
    case 0: return '5:00 pm'; // Sunday
    default: return '4:30 pm';
  }
}

function getProteinPowderTime(date: Date): string {
  const day = date.getDay(); // 0 is Sunday, 1 is Monday...
  switch (day) {
    case 1: return '4:30 pm'; // Monday
    case 2: return '6:15 pm'; // Tuesday
    case 3: return '9:15 pm'; // Wednesday
    case 4: return '7:15 pm'; // Thursday
    case 5: return '10:15 am'; // Friday
    case 6: return '6:15 pm'; // Saturday
    case 0: return '7:15 pm'; // Sunday
    default: return '4:30 pm';
  }
}
// Helper to parse "10:30am", "1pm" to minutes from midnight
function parseTime(timeStr: string): number {
    if (!timeStr) return 9999; 
    const match = timeStr.toLowerCase().match(/(\d+)(?::(\d+))?\s*(am|pm)/);
    if (!match) return 9999;
    
    let [_, hStr, mStr, meridian] = match;
    let h = parseInt(hStr);
    const m = mStr ? parseInt(mStr) : 0;
    
    if (meridian === 'pm' && h !== 12) h += 12;
    if (meridian === 'am' && h === 12) h = 0;
    
    return h * 60 + m;
}

function getEffectiveTime(section: typeof MEAL_SECTIONS[0], date: Date, userProfile: any, dayLog: any) {
    const dayTime = dayLog?.mealTimes?.[section.id];
    const profileTime = userProfile?.mealTimes?.[section.id];
    const dynamicTime = section.dynamicEveningTime ? getEveningTime(date) : section.dynamicProteinPowderTime ? getProteinPowderTime(date) : (section.time || '');
    return dayTime || profileTime || dynamicTime;
}
function MealSection({ 
    section, 
    entries, 
    date,
    onUpdate, 
    onDelete,
    isLocked,
    userProfile,
    dayMealTime
}: { 
    section: typeof MEAL_SECTIONS[0], 
    entries: DietEntry[], 
    date: Date,
    onUpdate: (id: string, data: Partial<DietEntry>) => void,
    onDelete: (id: string) => void,
    isLocked?: boolean,
    userProfile?: UserProfile | null,
    dayMealTime?: string
}) {
    const { setNodeRef } = useDroppable({ 
        id: `meal-${section.id}`,
        data: { type: 'meal-container', meal: section.id, disabled: isLocked },
        disabled: isLocked
    });
    const { user } = useAuth();
    const [isEditingTime, setIsEditingTime] = useState(false);

    // Prioritize user preference, then dynamic logic, then default
    const savedTime = userProfile?.mealTimes?.[section.id];
    
    // If we have a saved time, use it. Otherwise fall back to dynamic or default.
    // Note: Dynamic times (Evening/Protein Powder) might be desired over static defaults, 
    // but if user manually set a time, it should probably override everything for that section.
    const defaultTime = section.dynamicEveningTime ? getEveningTime(date) : section.dynamicProteinPowderTime ? getProteinPowderTime(date) : (section.time || '');
    // Priority: Day specific > User Profile Default > Global Default
    const displayTime = dayMealTime || savedTime || defaultTime;
    
    const [tempTime, setTempTime] = useState(displayTime);

    // Sync tempTime when displayTime changes (e.g. data loaded)
    useEffect(() => {
        setTempTime(displayTime);
    }, [displayTime]);

    const handleTimeSave = () => {
        if (!user) return;
        saveDayMealTime(user.uid, date, section.id, tempTime || '');
        setIsEditingTime(false);
    };

    return (
        <Box 
            ref={setNodeRef}
            bg="gray.50" 
            p={3} 
            borderRadius="md" 
            mb={4}
            border="1px dashed"
            borderColor="gray.200"
        >
            <HStack justify="space-between" mb={2}>
                <Text fontWeight="bold" color="teal.700">{section.label}</Text>
                
                <HStack>
                    {isEditingTime ? (
                         <HStack spacing={1}>
                            <Input 
                                size="xs" 
                                w="80px" 
                                value={tempTime} 
                                onChange={(e) => setTempTime(e.target.value)}
                                bg="white"
                                placeholder="10:00 am"
                            />
                            <IconButton 
                                aria-label="Save Time" 
                                icon={<Icon as={ChevronRightIcon} />} // Using CheckIcon would be better but not imported
                                size="xs" 
                                colorScheme="green"
                                onClick={handleTimeSave} 
                            />
                             <IconButton 
                                aria-label="Cancel" 
                                icon={<Icon as={DeleteIcon} />} // Using CloseIcon would be better
                                size="xs" 
                                variant="ghost"
                                onClick={() => {
                                    setTempTime(displayTime);
                                    setIsEditingTime(false);
                                }} 
                            />
                         </HStack>
                    ) : (
                         section.id !== 'other' && ( // Don't show time for 'Other' unless it has one?
                             <Badge 
                                colorScheme="purple" 
                                variant="subtle" 
                                cursor="pointer" 
                                onClick={() => {
                                    setTempTime(displayTime);
                                    setIsEditingTime(true);
                                }}
                                title="Click to edit time"
                                _hover={{ bg: "purple.100" }}
                             >
                                {displayTime || "Set Time"}
                             </Badge>
                         )
                    )}
                </HStack>
            </HStack>
            
            <SortableContext 
                id={`meal-${section.id}`}
                items={entries.map(e => e.id as string)} 
                strategy={verticalListSortingStrategy}
            >
                <VStack align="stretch" spacing={2} minH="50px">
                    {entries.length === 0 ? (
                        <Text fontSize="xs" color="gray.400" textAlign="center" py={2}>
                            Drop here
                        </Text>
                    ) : (
                        entries.map(entry => (
                            <DietEntryCard 
                                key={entry.id} 
                                entry={entry} 
                                onUpdate={onUpdate} 
                                onDelete={onDelete}
                                isLocked={isLocked}
                            />
                        ))
                    )}
                </VStack>
            </SortableContext>
        </Box>
    );
}

// Helper to save meal times
async function saveDayMealTime(userId: string, date: Date, sectionId: string, time: string) {
    if (!userId || !db) return;
    const dateKey = date.toISOString().split('T')[0];
    try {
        await setDoc(doc(db, `users/${userId}/dayLogs/${dateKey}`), {
            mealTimes: {
                [sectionId]: time
            }
        }, { merge: true });
    } catch (e) {
        console.error("Error saving daily meal time", e);
    }
}

export default function DietBuilder({ 
  selectedDate, 
  onDateChange, 
  userProfile,
  isEditingUnlocked,
  onUnlockChange 
}: { 
  selectedDate: Date, 
  onDateChange: (date: Date) => void, 
  userProfile?: UserProfile | null,
  isEditingUnlocked?: boolean,
  onUnlockChange?: (unlocked: boolean) => void
}) {
  const { user, isAdmin } = useAuth();
  const [entries, setEntries] = useState<DietEntry[]>([]);
  // Droppable moved to sub-components
  const toast = useToast();
  
  // State for Copy Diet Modal
  const { isOpen: isCopyOpen, onOpen: onCopyOpen, onClose: onCopyClose } = useDisclosure();
  const [copySourceOffset, setCopySourceOffset] = useState(7); // Default 7 days ago

  const isPastDate = (() => {
      const today = new Date();
      today.setHours(0,0,0,0);
      const current = new Date(selectedDate);
      current.setHours(0,0,0,0);
      return current < today;
  })();

  const isToday = (() => {
      const today = new Date();
      today.setHours(0,0,0,0);
      const current = new Date(selectedDate);
      current.setHours(0,0,0,0);
      return current.getTime() === today.getTime();
  })();

  // Unlock state now passed from props if available
  // If not passed (backward compat), default to false? 
  // But we are now controlling it from page.tsx.
  // We'll treat isEditingUnlocked as required for correct functionality, or default to false.
  const isUnlocked = isEditingUnlocked || false;
  const isLocked = isPastDate && !isUnlocked;
  
  // Real-time listener for current user's diet
  useEffect(() => {
    if (!user) {
      setEntries([]);
      return;
    }
    
    if (!db) return;

    // Calculate start and end of selected date
    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Using a subcollection 'dietEntries' for the user
    const q = query(
        collection(db, `users/${user.uid}/dietEntries`),
        where('createdAt', '>=', startOfDay.getTime()),
        where('createdAt', '<=', endOfDay.getTime()),
        orderBy('createdAt') 
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: DietEntry[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as DietEntry);
      });
      setEntries(data);
    }, (error) => {
         console.error("DietBuilder subscription error:", error);
         if (error.code === 'permission-denied') {
            toast({
                title: "Diet History Access Denied",
                description: "Cannot access your diet history. Check database rules.",
                status: "error",
                duration: 5000,
            });
         }
    });

    return () => unsubscribe();
  }, [user, selectedDate]);

  // Listener for Day Specific Settings (Meal Times)
  const [dayLog, setDayLog] = useState<any>(null);
  useEffect(() => {
      if (!user || !db) {
          setDayLog(null);
          return;
      }
      const dateKey = selectedDate.toISOString().split('T')[0];
      const unsubscribe = onSnapshot(doc(db, `users/${user.uid}/dayLogs/${dateKey}`), (docSnap) => {
          if (docSnap.exists()) {
              setDayLog(docSnap.data());
          } else {
              setDayLog(null);
          }
      });
      return () => unsubscribe();
  }, [user, selectedDate]);

  const handlePrevDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(selectedDate.getDate() - 1);
    onDateChange(newDate);
  };

  const handleNextDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(selectedDate.getDate() + 1);
    onDateChange(newDate);
  };

  const handleUpdateEntry = async (id: string, updates: Partial<DietEntry>) => {
    if (!user || !db) return;
    
    const currentEntry = entries.find(e => e.id === id);
    if (!currentEntry) return;

    const newUpdates = { ...updates };

    if (updates.quantity !== undefined && currentEntry.quantity > 0) {
        const ratioP = currentEntry.protein / currentEntry.quantity;
        const ratioC = currentEntry.calories / currentEntry.quantity;
        
        // Check for usage of NaN ratio (e.g. 0/0)
        const safeRatioP = isNaN(ratioP) ? 0 : ratioP;
        const safeRatioC = isNaN(ratioC) ? 0 : ratioC;
        
        // Only auto-update if protein/calories are not also being manually updated in this same call
        if (updates.protein === undefined) {
             updates.protein = parseFloat((updates.quantity * safeRatioP).toFixed(1));
        }
        if (updates.calories === undefined) {
             updates.calories = Math.round(updates.quantity * safeRatioC);
        }
    }
    
    try {
        await updateDoc(doc(db, `users/${user.uid}/dietEntries`, id), updates);
    } catch(e) {
        console.error("Update failed", e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user || !db) return;
    await deleteDoc(doc(db, `users/${user.uid}/dietEntries`, id));
  };
  
  const totalProtein = entries.reduce((sum, e) => sum + (e.protein || 0), 0);
  const totalCalories = entries.reduce((sum, e) => sum + (e.calories || 0), 0);

  // Target Logic
  const getProteinColor = () => {
    if (!userProfile) return "gray.500";
    const { min, max } = userProfile.proteinTarget;
    if (totalProtein >= min && totalProtein <= max) return "green.500";
    return "red.500";
  };

  const getCaloriesColor = () => {
    if (!userProfile) return "gray.500";
    const { min, max } = userProfile.calorieTarget;
    if (totalCalories >= min && totalCalories <= max) return "green.500";
    return "red.500";
  };
  
  const handleCopyDiet = async () => {
    if (!user || !db) return;
    const firestore = db;
    
    // Calculate source date range
    const targetDateStart = new Date(selectedDate);
    targetDateStart.setHours(0, 0, 0, 0);
    
    const sourceDateStart = new Date(targetDateStart);
    sourceDateStart.setDate(targetDateStart.getDate() - copySourceOffset);
    
    const sourceDateEnd = new Date(sourceDateStart);
    sourceDateEnd.setHours(23, 59, 59, 999);
    
    // Calculate time difference for shifting timestamps
    const timeShift = targetDateStart.getTime() - sourceDateStart.getTime();

    // Fetch source entries
    const q = query(
        collection(firestore, `users/${user.uid}/dietEntries`),
        where('createdAt', '>=', sourceDateStart.getTime()),
        where('createdAt', '<=', sourceDateEnd.getTime())
    );
      
    try {
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            toast({
                title: "No entries found",
                description: "There are no diet entries on the source date to copy.",
                status: "info",
                duration: 3000,
                isClosable: true,
            });
            onCopyClose();
            return;
        }

        const batch = writeBatch(firestore);
        
        querySnapshot.forEach((document) => {
            const data = document.data();
            const newDocRef = doc(collection(firestore, `users/${user.uid}/dietEntries`));
            
            // Create new entry with shifted timestamp
            const newEntry = {
                ...data,
                createdAt: (data.createdAt || 0) + timeShift,
                // Ensure legacy fields don't break things, but copying everything is usually safest for "clone"
                // Do NOT copy the ID
            };
            
            batch.set(newDocRef, newEntry);
        });

        await batch.commit();
        
        toast({
            title: "Diet Copied",
            description: `Successfully copied ${querySnapshot.size} entries.`,
            status: "success",
            duration: 3000,
            isClosable: true,
        });
        
        onCopyClose();

    } catch (e) {
        console.error("Error copying diet:", e);
        toast({
            title: "Error copying diet",
            description: "Something went wrong. Please try again.",
            status: "error",
            duration: 5000,
            isClosable: true,
        });
    }
  };

  return (
    <Box h="100%" display="flex" flexDirection="column">
      <VStack align="stretch" spacing={4} mb={4}>
         <HStack justify="space-between">
            <HStack>
               <Text fontSize="lg" fontWeight="bold">Daily Plan</Text>
               <Button size="xs" onClick={() => onDateChange(new Date())} leftIcon={<CalendarIcon />} display={{ base: 'none', md: 'flex' }}>
                 Today
               </Button>
            </HStack>
            
            <HStack>
               {isPastDate && (
                   <Button 
                     size="xs" 
                     leftIcon={isLocked ? <LockIcon /> : <UnlockIcon />} 
                     colorScheme={isLocked ? "gray" : "orange"}
                     variant="outline"
                     onClick={() => onUnlockChange && onUnlockChange(!isUnlocked)}
                   >
                     {isLocked ? "Locked" : "Unlocked"}
                   </Button>
               )}
               
               {!isPastDate && (isToday || entries.length === 0) && (
               <Button size="xs" leftIcon={<CopyIcon />} onClick={onCopyOpen} variant="ghost" title="Copy Diet">
                 Copy
               </Button>
               )}
               
               <HStack spacing={1}>
                   <IconButton 
                     aria-label="Previous Day" 
                     icon={<ChevronLeftIcon />} 
                     size="sm" 
                     onClick={handlePrevDay}
                   />
                   <Box position="relative">
                     <Button 
                        size="sm" 
                        variant="outline"
                        bg="white"
                        fontWeight="normal"
                        _hover={{ bg: "gray.50" }}
                        minW="160px"
                     >
                        {(() => {
                           const d = selectedDate;
                           const day = d.getDate();
                           const month = d.toLocaleString('en-US', { month: 'short' });
                           const year = d.getFullYear();
                           const weekday = d.toLocaleString('en-US', { weekday: 'short' });
                           return `${day} ${month} ${year}, ${weekday}`;
                        })()}
                     </Button>
                     <Input 
                       type="date" 
                       position="absolute"
                       top={0}
                       left={0}
                       w="100%"
                       h="100%"
                       opacity={0}
                       cursor="pointer"
                       value={selectedDate.toISOString().split('T')[0]}
                       onChange={(e) => {
                           if (e.target.valueAsDate) {
                               onDateChange(e.target.valueAsDate);
                           } else if (e.target.value) {
                                onDateChange(new Date(e.target.value));
                           }
                       }}
                     />
                   </Box>
                   <IconButton 
                     aria-label="Next Day" 
                     icon={<ChevronRightIcon />} 
                     size="sm" 
                     onClick={handleNextDay}
                   />
               </HStack>
            </HStack>
         </HStack>
         <StatGroup bg="teal.50" p={2} borderRadius="md" border="1px" borderColor="teal.100">
           <Stat>
             <StatLabel>
                Total Protein
                <Tooltip label={userProfile ? `Target: ${userProfile.proteinTarget.min}–${userProfile.proteinTarget.max}g` : "Loading..."} fontSize="sm">
                    <InfoIcon ml={2} color="gray.500" w={3} h={3} cursor="help"/>
                </Tooltip>
             </StatLabel>
             <StatNumber color={getProteinColor()}>{totalProtein.toFixed(1)}g</StatNumber>
           </Stat>
           <Stat>
             <StatLabel>
                Total Calories
                <Tooltip label={userProfile ? `Target: ${userProfile.calorieTarget.min}–${userProfile.calorieTarget.max}kcal` : "Loading..."} fontSize="sm">
                    <InfoIcon ml={2} color="gray.500" w={3} h={3} cursor="help"/>
                </Tooltip>
             </StatLabel>
             <StatNumber color={getCaloriesColor()}>{totalCalories.toFixed(0)} kcal</StatNumber>
           </Stat>
         </StatGroup>
      </VStack>

      <Box 
        flex={1} 
        overflowY="auto"
        p={1}
      >
         {(() => {
             const sortedSections = [...MEAL_SECTIONS].sort((a, b) => {
                 const timeA = getEffectiveTime(a, selectedDate, userProfile, dayLog);
                 const timeB = getEffectiveTime(b, selectedDate, userProfile, dayLog);
                 return parseTime(timeA) - parseTime(timeB);
             });

             return sortedSections.map(section => {
                 // Filter entries for this section
                 // Fallback: If entry has no meal, put in 'Other' if section is Other ?
                 // Or maybe 'Other' catches everything else? 
                 // Logic: 
                 // 1. Exact match
                 // 2. If section is 'other' and entry.meal is missing/undefined/invalid
                 const sectionEntries = entries.filter(e => {
                     if (section.id === 'other') {
                         return e.meal === 'other' || !e.meal || !MEAL_SECTIONS.find(ms => ms.id === e.meal);
                     }
                     return e.meal === section.id;
                 });

                 return (
                     <MealSection 
                        key={section.id} 
                        section={section} 
                        entries={sectionEntries} 
                        date={selectedDate}
                        onUpdate={handleUpdateEntry}
                        onDelete={handleDelete}
                        isLocked={isLocked}
                        userProfile={userProfile}
                        dayMealTime={dayLog?.mealTimes?.[section.id]}
                     />
                 );
             });
         })()}
      </Box>

      {/* Copy Diet Modal */}
      <Modal isOpen={isCopyOpen} onClose={onCopyClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Copy Diet From...</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack align="stretch" spacing={3}>
                <Box>
                    <Text fontSize="sm" color="gray.500">Copying to:</Text>
                    <Text fontWeight="bold">{selectedDate.toDateString()}</Text>
                </Box>
                
                <Box>
                    <Text fontSize="sm" color="gray.500" mb={1}>Copying from:</Text>
                    <Select value={copySourceOffset} onChange={(e) => setCopySourceOffset(parseInt(e.target.value))}>
                        <option value={1}>Yesterday</option>
                        <option value={7}>Last Week (Same Day)</option>
                        <option value={14}>2 Weeks Ago</option>
                    </Select>
                    <Text fontSize="xs" color="gray.500" mt={1}>
                        Source Date: {(() => {
                            const d = new Date(selectedDate);
                            d.setDate(selectedDate.getDate() - copySourceOffset);
                            return d.toDateString();
                        })()}
                    </Text>
                </Box>
            </VStack>
          </ModalBody>
          <ModalFooter>
             <Button mr={3} onClick={onCopyClose}>Cancel</Button>
             <Button colorScheme="blue" onClick={handleCopyDiet}>Copy Diet</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

    </Box>
  );
}
