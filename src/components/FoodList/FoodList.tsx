'use client';

import { 
  Box, 
  Text, 
  VStack, 
  HStack, 
  Input, 
  Button, 
  IconButton,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  NumberInput,
  NumberInputField,
  Badge,
  Card,
  CardBody,
  useToast,
  InputGroup,
  InputLeftElement
} from '@chakra-ui/react';
import { AddIcon, EditIcon, DeleteIcon, SearchIcon } from '@chakra-ui/icons'; // Lucide icons are installed but Chakra Icons are standard for Chakra
import { useEffect, useState } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { FoodItem } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useDraggable } from '@dnd-kit/core';

// Draggable Food Item Card
function FoodItemCard({ item, isAdmin, onEdit }: { item: FoodItem, isAdmin: boolean, onEdit: () => void }) {
  // Use first portion as default reference for dragging
  const defaultPortion = item.portions[0];
  const dragData = {
      ...item,
      // Flatten for the drag payload so Meal Planner receives what it expects (mostly)
      // We will handle the conversion in onDragEnd
      defaultQuantity: defaultPortion.quantity,
      defaultUnit: defaultPortion.unit,
      defaultProtein: defaultPortion.protein,
      defaultCalories: defaultPortion.calories,
      portions: item.portions,
      type: 'food' 
  };

  const {attributes, listeners, setNodeRef, transform} = useDraggable({
    id: `food-${item.id}`,
    data: dragData
  });
  
  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <Card 
      ref={setNodeRef} 
      style={style} 
      {...listeners} 
      {...attributes} 
      size="sm" 
      variant="outline" 
      cursor="grab"
      _active={{ cursor: 'grabbing' }}
    >
      <CardBody p={3}>
        <HStack justify="space-between">
          <VStack align="start" spacing={0}>
            <Text fontWeight="bold">{item.name}</Text>
            {item.portions.map((p, idx) => (
               <Text key={idx} fontSize="xs" color="gray.500">
                  {p.quantity} {p.unit} | {p.protein}g P | {p.calories} kcal
               </Text>
            ))}
          </VStack>
          {isAdmin && (
            <IconButton 
              aria-label="Edit" 
              icon={<EditIcon />} 
              size="xs" 
              variant="ghost" 
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              onPointerDown={(e) => e.stopPropagation()} 
            />
          )}
        </HStack>
      </CardBody>
    </Card>
  );
}

export default function FoodList() {
  const [items, setItems] = useState<FoodItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { isAdmin } = useAuth();
  const toast = useToast();
  
  // Form State
  const [newItem, setNewItem] = useState<FoodItem>({
    name: '',  
    portions: [{ quantity: 100, unit: 'g', protein: 0, calories: 0 }] 
  });

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, "foodItems"), orderBy("name"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const foodData: FoodItem[] = [];
      snapshot.forEach((doc) => {
        foodData.push({ id: doc.id, ...doc.data() } as FoodItem);
      });
      setItems(foodData);
    }, (error) => {
      console.error("Error fetching food items:", error);
      if (error.code === 'permission-denied') {
        toast({
          title: "Access Denied",
          description: "Check Firestore Security Rules. You need read access to 'foodItems'.",
          status: "error",
          duration: 10000,
          isClosable: true,
        });
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSaveItem = async () => {
    if (!newItem.name) return;
    
    if (!db) {
        toast({
            title: "Database Error",
            description: "Firestore is not initialized. Cannot save.",
            status: "error",
            duration: 5000,
            isClosable: true,
        });
        return;
    }

    // Check for duplicate name (case-insensitive)
    const normalizedName = newItem.name.trim().toLowerCase();
    const duplicate = items.find(item => 
        item.name.toLowerCase() === normalizedName && 
        item.id !== newItem.id // Ignore self if editing
    );

    if (duplicate) {
        toast({
            title: "Duplicate Item",
            description: `An item with the name "${newItem.name}" already exists.`,
            status: "error",
            duration: 3000,
            isClosable: true,
        });
        return;
    }
    
    try {
      if (newItem.id) {
          // Update existing
          const itemRef = doc(db, "foodItems", newItem.id);
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { id, ...data } = newItem; 
          await updateDoc(itemRef, data);
      } else {
          // Add new
          await addDoc(collection(db, "foodItems"), newItem);
      }
      onClose();
      resetForm();
    } catch (e) {
      console.error("Error saving document: ", e);
    }
  };

  const handleEditClick = (item: FoodItem) => {
      // Deep clone to avoid mutating the original item in the list
      const clonedItem = JSON.parse(JSON.stringify(item));
      setNewItem(clonedItem);
      onOpen();
  };

  const resetForm = () => {
      setNewItem({ 
          name: '', 
          portions: [{ quantity: 100, unit: 'g', protein: 0, calories: 0 }] 
      });
  };

  return (
    <Box h="100%" display="flex" flexDirection="column">
      <HStack justify="space-between" mb={4}>
        <Text fontSize="lg" fontWeight="bold">Nourishment Library</Text>
        {isAdmin && (
          <Button size="sm" leftIcon={<AddIcon />} colorScheme="teal" onClick={() => { resetForm(); onOpen(); }}>
            Add Item
          </Button>
        )}
      </HStack>
      
      <Box mb={4}>
        <InputGroup size="sm">
            <InputLeftElement pointerEvents="none">
                <SearchIcon color="gray.300" />
            </InputLeftElement>
            <Input 
                placeholder="Search food items..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                bg="white"
            />
        </InputGroup>
      </Box>

      <VStack spacing={2} align="stretch" overflowY="auto" flex={1}>
        {items.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase())).map((item) => (
          <FoodItemCard 
            key={item.id} 
            item={item} 
            isAdmin={isAdmin} 
            onEdit={() => handleEditClick(item)} 
          />
        ))}
      </VStack>

      {/* Add/Edit Item Modal */}
      <Modal isOpen={isOpen} onClose={() => { resetForm(); onClose(); }}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{newItem.id ? 'Edit Food Item' : 'Add New Food Item'}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <VStack spacing={4}>
              <FormControl>
                <FormLabel>Name</FormLabel>
                <Input 
                  value={newItem.name} 
                  onChange={(e) => setNewItem({...newItem, name: e.target.value})} 
                  placeholder="e.g. Chicken Breast" 
                />
              </FormControl>
              
              <Box w="full">
                <HStack justify="space-between" mb={2}>
                    <Text fontWeight="medium" fontSize="sm">Portions</Text>
                    <Button 
                        size="xs" 
                        leftIcon={<AddIcon />} 
                        onClick={() => {
                            setNewItem({
                                ...newItem,
                                portions: [...newItem.portions, { quantity: 100, unit: 'g', protein: 0, calories: 0 }]
                            });
                        }}
                    >
                        Add Portion
                    </Button>
                </HStack>

                <VStack spacing={3} align="stretch" maxH="400px" overflowY="auto">
                    {newItem.portions.map((portion, index) => (
                        <Card key={index} variant="outline" size="sm">
                            <CardBody p={3}>
                                <VStack spacing={3}>
                                    <HStack w="full" justify="space-between" align="center">
                                         <Badge colorScheme={index === 0 ? "green" : "gray"}>
                                            {index === 0 ? "Default / Drag Source" : `Portion ${index + 1}`}
                                         </Badge>
                                         {newItem.portions.length > 1 && (
                                             <IconButton
                                                aria-label="Remove portion"
                                                icon={<DeleteIcon />}
                                                size="xs"
                                                colorScheme="red"
                                                variant="ghost"
                                                onClick={() => {
                                                    const newPortions = newItem.portions.filter((_, i) => i !== index);
                                                    setNewItem({ ...newItem, portions: newPortions });
                                                }}
                                             />
                                         )}
                                    </HStack>
                                    <HStack w="full">
                                        <FormControl>
                                            <FormLabel fontSize="xs">Quantity</FormLabel>
                                            <NumberInput 
                                                size="sm"
                                                value={portion.quantity || 0} 
                                                onChange={(_, v) => {
                                                    const newPortions = [...newItem.portions];
                                                    newPortions[index] = { ...newPortions[index], quantity: isNaN(v) ? 0 : v };
                                                    setNewItem({...newItem, portions: newPortions});
                                                }}
                                                precision={2}
                                                step={0.25}
                                            >
                                                <NumberInputField />
                                            </NumberInput>
                                        </FormControl>
                                        <FormControl>
                                            <FormLabel fontSize="xs">Unit</FormLabel>
                                            <Input 
                                                size="sm"
                                                value={portion.unit} 
                                                onChange={(e) => {
                                                    const newPortions = [...newItem.portions];
                                                    newPortions[index] = { ...newPortions[index], unit: e.target.value };
                                                    setNewItem({...newItem, portions: newPortions});
                                                }}
                                            />
                                        </FormControl>
                                    </HStack>
                                    <HStack w="full">
                                        <FormControl>
                                            <FormLabel fontSize="xs">Protein (g)</FormLabel>
                                            <NumberInput 
                                                size="sm"
                                                value={portion.protein || 0} 
                                                onChange={(_, v) => {
                                                    const newPortions = [...newItem.portions];
                                                    newPortions[index] = { ...newPortions[index], protein: isNaN(v) ? 0 : v };
                                                    setNewItem({...newItem, portions: newPortions});
                                                }}
                                                precision={2}
                                                step={0.25}
                                            >
                                                <NumberInputField />
                                            </NumberInput>
                                        </FormControl>
                                        <FormControl>
                                            <FormLabel fontSize="xs">Calories (kcal)</FormLabel>
                                            <NumberInput 
                                                size="sm"
                                                value={portion.calories || 0} 
                                                onChange={(_, v) => {
                                                    const newPortions = [...newItem.portions];
                                                    newPortions[index] = { ...newPortions[index], calories: isNaN(v) ? 0 : v };
                                                    setNewItem({...newItem, portions: newPortions});
                                                }}
                                                precision={2}
                                                step={0.25}
                                            >
                                                <NumberInputField />
                                            </NumberInput>
                                        </FormControl>
                                    </HStack>
                                </VStack>
                            </CardBody>
                        </Card>
                    ))}
                </VStack>
              </Box>
            </VStack>
          </ModalBody>

          <ModalFooter>
             <Button colorScheme="blue" mr={3} onClick={handleSaveItem}>
              {newItem.id ? 'Update' : 'Save'}
            </Button>
            <Button onClick={() => { resetForm(); onClose(); }}>Cancel</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
