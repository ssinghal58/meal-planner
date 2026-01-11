'use client';

import { useState } from 'react';
import { 
  Box, 
  Button, 
  VStack, 
  Heading, 
  Text, 
  Container, 
  SimpleGrid, 
  useRadio, 
  useRadioGroup, 
  HStack, 
  FormControl, 
  FormLabel, 
  RangeSlider, 
  RangeSliderTrack, 
  RangeSliderFilledTrack, 
  RangeSliderThumb, 
  NumberInput, 
  NumberInputField, 
  Icon,
  useToast,
  Tooltip
} from '@chakra-ui/react';
import { Info } from 'lucide-react';
import { UserProfile } from '@/types';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { MEAL_SECTIONS, parseTime } from '@/constants';
import { Input, IconButton } from '@chakra-ui/react';
import { DeleteIcon } from '@chakra-ui/icons';

interface OnboardingProps {
  onComplete: () => void;
  initialData?: Partial<UserProfile>;
}

// Custom Radio Card Component
function RadioCard(props: any) {
  const { getInputProps, getRadioProps } = useRadio(props);
  const input = getInputProps();
  const radio = getRadioProps();

  return (
    <Box as="label" width="100%">
      <input {...input} />
      <Box
        {...radio}
        cursor="pointer"
        borderWidth="1px"
        borderRadius="md"
        boxShadow="sm"
        _checked={{
          bg: 'teal.50',
          borderColor: 'teal.500',
        }}
        _focus={{
          boxShadow: 'outline',
        }}
        px={5}
        py={3}
      >
        {props.children}
      </Box>
    </Box>
  );
}

function StepGoal({ formData, setFormData, onNext, onBack }: any) {
    const options = [
        { value: 'lose_weight', label: 'Lose Weight' },
        { value: 'maintain_weight', label: 'Maintain Weight' },
        { value: 'gain_weight', label: 'Gain Weight' },
        { value: 'muscle_gain', label: 'Muscle Gain' },
        { value: 'fat_loss', label: 'Fat Loss' },
        { value: 'recomposition', label: 'Body Recomposition' },
        { value: 'strength_gain', label: 'Strength Gain' },
        { value: 'endurance', label: 'Endurance' },
        { value: 'general_fitness', label: 'General Fitness' },
        { value: 'health_improvement', label: 'Health Improvement' },
        { value: 'cutting', label: 'Cutting' },
        { value: 'bulking', label: 'Bulking' },
        { value: 'other', label: 'Other' },
    ];

    const toggleGoal = (value: string) => {
        const currentGoals = formData.goal || [];
        if (currentGoals.includes(value)) {
            setFormData({ ...formData, goal: currentGoals.filter((g: string) => g !== value) });
        } else {
            setFormData({ ...formData, goal: [...currentGoals, value] });
        }
    };

    return (
      <VStack spacing={6} width="100%">
        <Box textAlign="center">
            <Heading size="md" mb={2}>What are your goals?</Heading>
            <Text color="gray.500" fontSize="sm">Select all that apply.</Text>
        </Box>
        
        <SimpleGrid columns={2} spacing={3} width="100%">
           {options.map((opt) => {
             const isSelected = (formData.goal || []).includes(opt.value);
             return (
               <Box 
                key={opt.value} 
                onClick={() => toggleGoal(opt.value)}
                cursor="pointer"
                borderWidth="1px"
                borderRadius="md"
                boxShadow="sm"
                bg={isSelected ? 'teal.50' : 'white'}
                borderColor={isSelected ? 'teal.500' : 'gray.200'}
                px={4}
                py={3}
                _hover={{ borderColor: 'teal.300' }}
               >
                 <Text fontWeight={isSelected ? "bold" : "normal"} textAlign="center" fontSize="sm">{opt.label}</Text>
               </Box>
             );
           })}
        </SimpleGrid>
        
        <HStack width="full">
            <Button variant="ghost" onClick={onBack}>Back</Button>
            <Button 
                colorScheme="teal" 
                flex={1}
                onClick={onNext} 
                isDisabled={!formData.goal || formData.goal.length === 0}
            >
                Next
            </Button>
        </HStack>
      </VStack>
    );
}

function StepTargets({ formData, setFormData, onSave, onBack, loading }: any) {
    return (
      <VStack spacing={8} width="100%">
        <Heading size="md">Set your Daily Targets</Heading>
        <Text color="gray.500" fontSize="sm">
            Define the ideal range for your daily intake.
        </Text>

        <FormControl>
            <FormLabel>Protein Target (grams)</FormLabel>
            <HStack mb={2}>
                <NumberInput 
                    size="sm" 
                    maxW="80px" 
                    value={formData.proteinTarget?.min} 
                    onChange={(_, val) => setFormData({ ...formData, proteinTarget: { ...formData.proteinTarget!, min: val } })}
                >
                    <NumberInputField />
                </NumberInput>
                <Text>-</Text>
                <NumberInput 
                    size="sm" 
                    maxW="80px" 
                    value={formData.proteinTarget?.max} 
                    onChange={(_, val) => setFormData({ ...formData, proteinTarget: { ...formData.proteinTarget!, max: val } })}
                >
                    <NumberInputField />
                </NumberInput>
                <Text>g</Text>
            </HStack>
            <RangeSlider 
                // eslint-disable-next-line jsx-a11y/aria-proptypes
                aria-label={['min', 'max']} 
                min={0} 
                max={300} 
                step={5}
                value={[formData.proteinTarget?.min || 90, formData.proteinTarget?.max || 110]}
                onChange={(val) => setFormData({ ...formData, proteinTarget: { min: val[0], max: val[1] } })}
            >
                <RangeSliderTrack>
                    <RangeSliderFilledTrack />
                </RangeSliderTrack>
                <RangeSliderThumb index={0} />
                <RangeSliderThumb index={1} />
            </RangeSlider>
        </FormControl>

        <FormControl>
            <FormLabel>Daily Calories (kcal)</FormLabel>
             <HStack mb={2}>
                <NumberInput 
                    size="sm" 
                    maxW="100px" 
                    value={formData.calorieTarget?.min} 
                    onChange={(_, val) => setFormData({ ...formData, calorieTarget: { ...formData.calorieTarget!, min: val } })}
                >
                    <NumberInputField />
                </NumberInput>
                <Text>-</Text>
                <NumberInput 
                    size="sm" 
                    maxW="100px" 
                    value={formData.calorieTarget?.max} 
                    onChange={(_, val) => setFormData({ ...formData, calorieTarget: { ...formData.calorieTarget!, max: val } })}
                >
                    <NumberInputField />
                </NumberInput>
                <Text>kcal</Text>
            </HStack>
            <RangeSlider 
                // eslint-disable-next-line jsx-a11y/aria-proptypes
                aria-label={['min', 'max']} 
                min={1000} 
                max={4000} 
                step={50}
                value={[formData.calorieTarget?.min || 1700, formData.calorieTarget?.max || 1800]}
                onChange={(val) => setFormData({ ...formData, calorieTarget: { min: val[0], max: val[1] } })}
            >
                <RangeSliderTrack>
                    <RangeSliderFilledTrack />
                </RangeSliderTrack>
                <RangeSliderThumb index={0} />
                <RangeSliderThumb index={1} />
            </RangeSlider>
        </FormControl>
        
        <HStack width="full">
            <Button variant="ghost" onClick={onBack}>Back</Button>
            <Button 
                colorScheme="teal" 
                flex={1}
                onClick={onSave} 
                isLoading={loading}
            >
                Finish
            </Button>
        </HStack>
      </VStack>
    );
}

function StepMealTimes({ formData, setFormData, onNext, onBack }: any) {
    const mealSections = formData.mealSections || MEAL_SECTIONS;
    const mealTimes = formData.mealTimes || {};

    const handleTimeChange = (id: string, time: string | null) => {
        setFormData({
            ...formData,
            mealTimes: {
                ...mealTimes,
                [id]: time
            }
        });
    };

    const handleAddSection = () => {
        const newId = `custom_${Date.now()}`;
        setFormData({
            ...formData,
            mealSections: [...mealSections, { id: newId, label: 'New Meal', time: '12:00pm' }]
        });
    };

    const handleRemoveSection = (id: string) => {
        if (id === 'other') return;
        setFormData({
            ...formData,
            mealSections: mealSections.filter((s: any) => s.id !== id)
        });
    };

    const handleUpdateLabel = (id: string, label: string) => {
        setFormData({
            ...formData,
            mealSections: mealSections.map((s: any) => s.id === id ? { ...s, label } : s)
        });
    };

    return (
        <VStack spacing={6} width="100%">
            <Box textAlign="center">
                <Heading size="md" mb={2}>Customise Meal Sections</Heading>
                <Text color="gray.500" fontSize="sm">Add, remove or rename your default meals.</Text>
            </Box>

            <VStack spacing={3} width="100%" align="stretch" maxH="350px" overflowY="auto" p={1}>
                {[...mealSections]
                    .sort((a: any, b: any) => {
                        const tA = mealTimes[a.id] || a.time;
                        const tB = mealTimes[b.id] || b.time;
                        return parseTime(tA) - parseTime(tB);
                    })
                    .map((section: any) => (
                    <VStack key={section.id} align="stretch" bg="gray.50" p={3} borderRadius="md" border="1px" borderColor="gray.100" spacing={2}>
                        <HStack justify="space-between">
                            <Input 
                                size="sm" 
                                fontWeight="bold"
                                value={section.label} 
                                onChange={(e) => handleUpdateLabel(section.id, e.target.value)}
                                bg="white"
                                placeholder="Meal Name"
                            />
                            {section.id !== 'other' && (
                                <IconButton 
                                    aria-label="Remove" 
                                    icon={<DeleteIcon />} 
                                    size="xs" 
                                    colorScheme="red" 
                                    variant="ghost" 
                                    onClick={() => handleRemoveSection(section.id)}
                                />
                            )}
                        </HStack>
                        <HStack>
                            <Text fontSize="xs" color="gray.500">Default Time:</Text>
                            <Input 
                                size="xs" 
                                width="100px" 
                                bg="white"
                                value={mealTimes[section.id] || section.time || ''} 
                                onChange={(e) => handleTimeChange(section.id, e.target.value || null)}
                                placeholder="No Time"
                            />
                        </HStack>
                    </VStack>
                ))}
                <Button size="sm" variant="outline" onClick={handleAddSection}>Add Meal</Button>
            </VStack>

            <HStack width="full">
                <Button variant="ghost" onClick={onBack}>Back</Button>
                <Button 
                    colorScheme="teal" 
                    flex={1}
                    onClick={onNext} 
                >
                    Next
                </Button>
            </HStack>
        </VStack>
    );
}

// Step Components
function StepProfile({ formData, setFormData, onNext, firstName }: any) {
    const { getRootProps, getRadioProps } = useRadioGroup({
      name: 'sex',
      value: formData.sex,
      onChange: (val) => setFormData({ ...formData, sex: val }),
    });
    const group = getRootProps();

    return (
      <VStack spacing={8} width="100%">
        <Box textAlign="center">
            <Text fontSize="xl" fontWeight="bold" color="teal.600" mb={1}>Hi {firstName} 👋</Text>
            <Text color="gray.500">Let's get to know you better</Text>
        </Box>

        {/* Gender Selection */}
        <FormControl isRequired>
            <FormLabel textAlign="center" mb={3}>Gender</FormLabel>
            <HStack {...group} width="100%" spacing={4} justify="center">
            {['Male', 'Female'].map((value) => {
                const radio = getRadioProps({ value: value.toLowerCase() });
                return (
                <RadioCard key={value} {...radio}>
                    <Text textAlign="center" fontWeight="bold" px={4}>{value}</Text>
                </RadioCard>
                );
            })}
            </HStack>
        </FormControl>
        
        {/* Stats Grid */}
        <SimpleGrid columns={2} spacing={6} width="100%">
            <FormControl isRequired>
                <HStack spacing={1} mb={1}>
                    <FormLabel fontSize="sm" color="gray.600" mb={0}>Height (cm)</FormLabel>
                    <Tooltip 
                        hasArrow 
                        label={
                            <Box p={2}>
                                <Text fontWeight="bold" mb={2} fontSize="xs" textAlign="center">Height Conversion</Text>
                                <SimpleGrid columns={2} spacingX={4} spacingY={1} fontSize="xs">
                                    <Text>5'0" ≈ 152cm</Text>
                                    <Text>5'1" ≈ 155cm</Text>
                                    <Text>5'2" ≈ 157cm</Text>
                                    <Text>5'3" ≈ 160cm</Text>
                                    <Text>5'4" ≈ 163cm</Text>
                                    <Text>5'5" ≈ 165cm</Text>
                                    <Text>5'6" ≈ 168cm</Text>
                                    <Text>5'7" ≈ 170cm</Text>
                                    <Text>5'8" ≈ 173cm</Text>
                                    <Text>5'9" ≈ 175cm</Text>
                                    <Text>5'10" ≈ 178cm</Text>
                                    <Text>5'11" ≈ 180cm</Text>
                                    <Text>6'0" ≈ 183cm</Text>
                                </SimpleGrid>
                            </Box>
                        } 
                        placement="right"
                        bg="gray.700"
                    >
                        <span><Icon as={Info} boxSize={3} color="gray.400" cursor="help" /></span>
                    </Tooltip>
                </HStack>
                <NumberInput 
                    value={formData.height || ''} 
                    onChange={(_, val) => setFormData({ ...formData, height: val })}
                    min={0}
                >
                    <NumberInputField placeholder="175" />
                </NumberInput>
            </FormControl>
            
             <FormControl isRequired>
                <FormLabel fontSize="sm" color="gray.600">Age</FormLabel>
                <NumberInput 
                    value={formData.age || ''} 
                    onChange={(_, val) => setFormData({ ...formData, age: val })}
                    min={0}
                    max={120}
                >
                    <NumberInputField placeholder="30" />
                </NumberInput>
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontSize="sm" color="gray.600">Current Weight (kg)</FormLabel>
                <NumberInput 
                    value={formData.weight || ''} 
                    onChange={(_, val) => setFormData({ ...formData, weight: val })}
                    min={0}
                    precision={1}
                >
                    <NumberInputField placeholder="75" />
                </NumberInput>
            </FormControl>
            
            <FormControl isRequired>
                <FormLabel fontSize="sm" color="gray.600">Target Weight (kg)</FormLabel>
                 <NumberInput 
                    value={formData.targetWeight || ''} 
                    onChange={(_, val) => setFormData({ ...formData, targetWeight: val })}
                    min={0}
                    precision={1}
                >
                    <NumberInputField placeholder="70" />
                </NumberInput>
            </FormControl>
        </SimpleGrid>

        <Button 
            colorScheme="teal" 
            size="lg"
            width="full" 
            onClick={onNext} 
            isDisabled={!formData.sex || !formData.height || !formData.weight || !formData.targetWeight || !formData.age}
            mt={4}
        >
            Next
        </Button>
      </VStack>
    );
}

export default function Onboarding({ onComplete, initialData }: OnboardingProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<Partial<UserProfile>>(initialData || {
    sex: undefined,
    height: undefined,
    weight: undefined,
    targetWeight: undefined,
    age: undefined,
    goal: [],
    proteinTarget: { min: 90, max: 110 },
    calorieTarget: { min: 1700, max: 1800 },
  });

  const handleNext = () => {
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSave = async () => {
    if (!user || !db) return;
    setLoading(true);
    
    try {
        const profileData: UserProfile = {
            sex: formData.sex as 'male' | 'female',
            height: formData.height!,
            weight: formData.weight!,
            targetWeight: formData.targetWeight!,
            age: formData.age!,
            goal: formData.goal as any,
            proteinTarget: formData.proteinTarget!,
            calorieTarget: formData.calorieTarget!,
            mealTimes: formData.mealTimes || {},
            mealSections: formData.mealSections || MEAL_SECTIONS,
            isOnboardingComplete: true
        };
        
        await setDoc(doc(db, `users/${user.uid}`), profileData, { merge: true });
        
        toast({
            title: "Profile Saved",
            status: "success",
            duration: 2000,
        });
        
        onComplete();
    } catch (e) {
        console.error("Error saving profile", e);
        toast({
            title: "Error saving profile",
            status: "error",
        });
    } finally {
        setLoading(false);
    }
  };





  const firstName = user?.displayName ? user.displayName.split(' ')[0] : 'there';

  return (
    <Container centerContent p={4}>
      <Box 
        p={8} 
        maxWidth="500px" 
        width="100%" 
        borderWidth="1px" 
        borderRadius="lg" 
        overflow="hidden"
        boxShadow="lg"
        bg="white"
      >
        <VStack spacing={4}>
            {step === 1 && <StepProfile formData={formData} setFormData={setFormData} onNext={handleNext} firstName={firstName} />}
            {step === 2 && <StepGoal formData={formData} setFormData={setFormData} onNext={handleNext} onBack={handleBack} />}
            {step === 3 && <StepMealTimes formData={formData} setFormData={setFormData} onNext={handleNext} onBack={handleBack} />}
            {step === 4 && <StepTargets formData={formData} setFormData={setFormData} onSave={handleSave} onBack={handleBack} loading={loading} />}
        </VStack>
      </Box>
    </Container>
  );
}
