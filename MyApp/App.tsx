import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {StyleSheet, Text, View,TextInput, Image,Button, ScrollView,ImageSourcePropType,TouchableOpacity, FlatList, Alert, KeyboardAvoidingView, Platform} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RadioButton, PaperProvider } from 'react-native-paper';

const Stack = createNativeStackNavigator();

// ---------- Menu Manager types ----------
type Course = 'Starter' | 'Main Course' | 'Dessert';

interface MenuItem {
  id: string;
  dishName: string;
  description: string;
  course: Course;
  price: number;
}

interface MenuFormErrors {
  dishName?: string;
  description?: string;
  course?: string;
  price?: string;
}

// ---------- Menu Manager constants ----------
const COURSES: Course[] = ['Starter', 'Main Course', 'Dessert'];

const COURSE_HINTS: { [course: string]: string } = {
  Starter: 'Small dishes to begin the meal',
  'Main Course': 'The main part of the meal',
  Dessert: 'Something sweet to finish off',
};

// =====================================================================
// REUSABLE FUNCTIONS
// =====================================================================

// Shows a price like R120.00
function formatPrice(price: number) {
  return 'R' + price.toFixed(2);
}

// Shows a message on a phone or in a web browser (used instead of repeating the
// Platform.OS check on every screen). onClose runs once the message is closed.
function showMessage(title: string, message: string, onClose?: () => void) {
  if (Platform.OS === 'web') {
    window.alert(title + '\n' + message);
    if (onClose) {
      onClose();
    }
    return;
  }

  Alert.alert(title, message, [{ text: 'OK', onPress: onClose }], {
    cancelable: false,
  });
}

// Asks "are you sure?" on a phone or in a web browser
function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void
) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

// Searches by dish name and filters by course
function filterMenuItems(
  items: MenuItem[],
  searchText: string,
  courseFilter: string
) {
  const search = searchText.trim().toLowerCase();

  return items.filter((item) => {
    const matchesCourse = courseFilter === 'All' || item.course === courseFilter;
    const matchesName = item.dishName.toLowerCase().includes(search);
    return matchesCourse && matchesName;
  });
}

// Total, average price and the number of dishes in each course
function calculateMenuStats(items: MenuItem[]) {
  const courseCounts: { [course: string]: number } = {
    Starter: 0,
    'Main Course': 0,
    Dessert: 0,
  };
  let priceTotal = 0;

  for (let i = 0; i < items.length; i++) {
    courseCounts[items[i].course] += 1;
    priceTotal += items[i].price;
  }

  const totalItems = items.length;
  const averagePrice = totalItems === 0 ? 0 : priceTotal / totalItems;

  return { totalItems, averagePrice, courseCounts };
}

// Checks the add / edit form and returns an error message for every bad field
function validateMenuForm(
  dishName: string,
  description: string,
  course: string,
  price: string,
  menuItems: MenuItem[],
  editingId: string
) {
  const errors: MenuFormErrors = {};
  const name = dishName.trim();

  // The dish being edited is allowed to keep its own name
  const nameAlreadyUsed = menuItems.some(
    (item) =>
      item.id !== editingId && item.dishName.toLowerCase() === name.toLowerCase()
  );

  if (name === '') {
    errors.dishName = 'Please enter the dish name.';
  } else if (name.length < 2) {
    errors.dishName = 'The dish name must be at least 2 characters.';
  } else if (nameAlreadyUsed) {
    errors.dishName = 'A dish with this name is already on the menu.';
  }

  if (description.trim() === '') {
    errors.description = 'Please enter a short description.';
  }

  if (course === '') {
    errors.course = 'Please select a course.';
  }

  const numericPrice = Number(price.trim().replace(',', '.'));
  if (price.trim() === '') {
    errors.price = 'Please enter the price.';
  } else if (isNaN(numericPrice) || numericPrice <= 0) {
    errors.price = 'Price must be a number greater than 0.';
  }

  return errors;
}

function hasErrors(errors: MenuFormErrors) {
  return Object.values(errors).some((message) => message !== undefined);
}

// =====================================================================
// REUSABLE COMPONENTS
// =====================================================================

// One dish on the menu list, with Edit and Delete buttons
function MenuCard({
  item,
  onEdit,
  onDelete,
}: {
  item: MenuItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.menuCard}>
      <View style={styles.menuCardHeader}>
        <Text style={styles.menuCardName}>{item.dishName}</Text>
        <Text style={styles.menuCardPrice}>{formatPrice(item.price)}</Text>
      </View>
      <Text style={styles.menuCardCourse}>{item.course}</Text>
      <Text style={styles.menuCardDescription}>{item.description}</Text>

      <View style={styles.menuActionButtons}>
        <TouchableOpacity style={styles.editMenuButton} onPress={onEdit}>
          <Text style={styles.menuActionText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteMenuButton} onPress={onDelete}>
          <Text style={styles.menuActionText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// A number with a label, used on the statistics screen
function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.menuStatCard}>
      <Text style={styles.menuStatValue}>{value}</Text>
      <Text style={styles.menuStatLabel}>{label}</Text>
    </View>
  );
}

// The form used by BOTH the Add screen and the Edit screen.
// If initialItem is given, the form starts filled in with that dish.
function MenuItemForm({
  initialItem,
  menuItems,
  title,
  subtitle,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initialItem?: MenuItem;
  menuItems: MenuItem[];
  title: string;
  subtitle: string;
  submitLabel: string;
  onSubmit: (item: MenuItem) => void;
  onCancel: () => void;
}) {
  const [dishName, setDishName] = useState(initialItem ? initialItem.dishName : '');
  const [description, setDescription] = useState(
    initialItem ? initialItem.description : ''
  );
  const [course, setCourse] = useState<Course | ''>(
    initialItem ? initialItem.course : ''
  );
  const [price, setPrice] = useState(initialItem ? String(initialItem.price) : '');
  const [formErrors, setFormErrors] = useState<MenuFormErrors>({});

  // Removes the error for one field as soon as the chef starts fixing it
  const clearError = (field: keyof MenuFormErrors) => {
    setFormErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }));
  };

  const submitForm = () => {
    const found = validateMenuForm(
      dishName,
      description,
      course,
      price,
      menuItems,
      initialItem ? initialItem.id : ''
    );
    setFormErrors(found);

    if (hasErrors(found) || course === '') {
      return;
    }

    onSubmit({
      id: initialItem ? initialItem.id : Date.now().toString(),
      dishName: dishName.trim(),
      description: description.trim(),
      course,
      price: Number(price.trim().replace(',', '.')),
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.menuFormScroll}
        >
          <View style={[styles.addSkillCard, styles.menuFormCard]}>
            <Text style={styles.sectionTitle}>{title}</Text>
            <Text style={styles.sectionSubtitle}>{subtitle}</Text>

            {hasErrors(formErrors) && (
              <Text style={styles.menuErrorBanner}>
                Please fix the highlighted fields below.
              </Text>
            )}

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Dish Name</Text>
              <TextInput
                style={[
                  styles.modernInput,
                  !!formErrors.dishName && styles.menuInputError,
                ]}
                placeholder="e.g. Bobotie"
                placeholderTextColor="#94A3B8"
                value={dishName}
                onChangeText={(newText) => {
                  setDishName(newText);
                  clearError('dishName');
                }}
              />
              {!!formErrors.dishName && (
                <Text style={styles.menuFieldError}>{formErrors.dishName}</Text>
              )}
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Description</Text>
              <TextInput
                style={[
                  styles.modernInput,
                  styles.menuMultilineInput,
                  !!formErrors.description && styles.menuInputError,
                ]}
                placeholder="Describe the dish, its ingredients, preparation style..."
                placeholderTextColor="#94A3B8"
                value={description}
                onChangeText={(newText) => {
                  setDescription(newText);
                  clearError('description');
                }}
                multiline
                numberOfLines={4}
              />
              {!!formErrors.description && (
                <Text style={styles.menuFieldError}>
                  {formErrors.description}
                </Text>
              )}
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Course</Text>
              {COURSES.map((option) => (
                <TouchableOpacity
                  key={option}
                  activeOpacity={0.8}
                  style={[
                    styles.courseOption,
                    course === option && styles.selectedCourseOption,
                  ]}
                  onPress={() => {
                    setCourse(option);
                    clearError('course');
                  }}
                >
                  <RadioButton
                    value={option}
                    status={course === option ? 'checked' : 'unchecked'}
                    onPress={() => {
                      setCourse(option);
                      clearError('course');
                    }}
                    color="#2563EB"
                  />
                  <View style={styles.courseTitleContainer}>
                    <Text style={styles.courseTitle}>{option}</Text>
                    <Text style={styles.courseDescription}>
                      {COURSE_HINTS[option]}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
              {!!formErrors.course && (
                <Text style={styles.menuFieldError}>{formErrors.course}</Text>
              )}
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Price (R)</Text>
              <TextInput
                style={[
                  styles.modernInput,
                  !!formErrors.price && styles.menuInputError,
                ]}
                placeholder="e.g. 120"
                placeholderTextColor="#94A3B8"
                value={price}
                onChangeText={(newText) => {
                  setPrice(newText);
                  clearError('price');
                }}
                keyboardType="decimal-pad"
              />
              {!!formErrors.price && (
                <Text style={styles.menuFieldError}>{formErrors.price}</Text>
              )}
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              onPress={submitForm}
            >
              <Text style={styles.primaryButtonText}>{submitLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelMenuButton}
              activeOpacity={0.8}
              onPress={onCancel}
            >
              <Text style={styles.cancelMenuButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// =====================================================================
// APP
// =====================================================================

export default function App() {
  useEffect(() => {
    console.log('App Starting');
  }, []);

  // The menu list lives here so every menu screen shares it
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  const addMenuItem = (item: MenuItem) => {
    setMenuItems((currentItems) => [...currentItems, item]);
  };

  // Update an existing menu item.
  const updateMenuItem = (updatedItem: MenuItem) => {
    setMenuItems((currentItems) =>
      currentItems.map((item) =>
        item.id === updatedItem.id ? updatedItem : item
      )
    );
  };

  // Delete a menu item.
  const deleteMenuItem = (itemId: string) => {
    setMenuItems((currentItems) =>
      currentItems.filter((item) => item.id !== itemId)
    );
  };

  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: {
              backgroundColor: '#2563EB',
            },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen
            name="Home"
            component={MainScreen}
            options={{
              title: 'My Profile',
            }}
          />
          <Stack.Screen
            name="ViewDetails"
            component={ViewDetails}
            options={{
              title: 'favourite Language',
            }}
          />
          <Stack.Screen
            name="ListSkills"
            component={ListSkills}
            options={{
              title: 'My skills',
            }}
          />

          {/* Menu Manager screens */}
          <Stack.Screen
            name="MenuList"
            options={{ title: "Christoffel's Menu" }}
          >
            {(props) => (
              <MenuListScreen
                {...props}
                menuItems={menuItems}
                deleteMenuItem={deleteMenuItem}
              />
            )}
          </Stack.Screen>
          <Stack.Screen
            name="AddMenuItem"
            options={{ title: 'Add a New Dish' }}
          >
            {(props) => (
              <AddMenuItemScreen
                {...props}
                menuItems={menuItems}
                addMenuItem={addMenuItem}
              />
            )}
          </Stack.Screen>
          <Stack.Screen
            name="EditMenuItem"
            options={{ title: 'Edit Menu Item' }}
          >
            {(props) => (
              <EditMenuItemScreen
                {...props}
                menuItems={menuItems}
                updateMenuItem={updateMenuItem}
              />
            )}
          </Stack.Screen>
          <Stack.Screen
            name="MenuStats"
            options={{ title: 'Menu Statistics' }}
          >
            {(props) => <MenuStatsScreen {...props} menuItems={menuItems} />}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar style="auto" />
    </PaperProvider>
  );
}

function sayHello() {
  let A = 20;
  let B = 50;
  let sum = A + B;

  console.log('The sum for A + B IS :' + sum);
  console.log('Hello This is Mast5112');
}

function MainScreen({ navigation }: { navigation: any }) {
  const [Name, setName] = useState('');
  const [Surname, setSurname] = useState('');
  const [Error, setError] = useState('');

  const submitDetails = () => {
    if (Name.trim() === '' || Surname.trim() === '') {
      setError('Please enter your name and surname');
      return;
    }

    setError('');

    navigation.navigate('ViewDetails', {
      NameSend: Name,
      Surname: Surname,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.logoCircle}>
          <Image
            source={require('./Images/ReactNative.png')}
            style={styles.logoImage}
          />
        </View>

        <Text style={styles.welcomeTitle}>Welcome!</Text>

        <Text style={styles.welcomeSubtitle}> Create your Profile </Text>

        <Text style={styles.description}>
          Enter your details below to Continue to you programming profile.
        </Text>

        {Error !== '' && (
          <View>
            <Text style={styles.errorText}>{Error}</Text>
          </View>
        )}

        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}>First Name</Text>

          <TextInput
            style={styles.modernInput}
            placeholder="Enter your first name"
            value={Name}
            onChangeText={(newText) => setName(newText)}
          />
        </View>

        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}> Surname</Text>

          <TextInput
            style={styles.modernInput}
            placeholder="Enter your surname"
            value={Surname}
            onChangeText={(newText) => setSurname(newText)}
          />
        </View>

        <View style={styles.buttonContainer}>
          <Button title="Continue" onPress={submitDetails} />
        </View>

        <View style={styles.buttonContainer}>
          <Button
            title="List Skills"
            onPress={() => navigation.navigate('ListSkills')}
          />
        </View>

        {/* Entry point to the Menu Manager */}
        <View style={styles.buttonContainer}>
          <Button
            title="Chef's Menu"
            onPress={() => navigation.navigate('MenuList')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function isEmpty(value: any) {
  return (
    value == null ||
    (value.hasOwnProperty('length') && value.length === 0) ||
    (value.constructor === Object && Object.keys(value).length === 0)
  );
}

function ViewDetails({ route, navigation }: { route: any; navigation: any }) {
  const NameGet = route.params.NameSend;
  const SurnameGet = route.params.Surname;
  const [selectedValue, setSelectedValue] = useState('0');
  const [iSelect, setIntValue] = useState(0);

  const blockArray: { [key: number]: ImageSourcePropType } = {
    1: require('./Images/html images.jpg'),
    2: require('./Images/kotlin.jpg'),
    3: require('./Images/reactnativeTwo.png'),
  };

  const processSelection = () => {
    setIntValue(Number(selectedValue));
  };

  const getLanguageName = () => {
    if (selectedValue === '1') {
      return 'React Native';
    }
    if (selectedValue === '2') {
      return 'Kotlin';
    }
    if (selectedValue === '3') {
      return 'HTML and CSS';
    }
    return 'Not selected';
  };

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{ flex: 0, alignItems: 'center', justifyContent: 'center' }}
      >
        <View style={styles.greetingCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {NameGet.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      <SafeAreaView style={styles.container}>
        <ScrollView>
          <Text style={styles.WelcomeText}>View Details</Text>

          <Text style={styles.detailText}>Name: {NameGet}</Text>

          <Text style={styles.detailText}>Surname: {SurnameGet}</Text>

          <Text style={styles.questionText}>
            Choose your favourite programming language:
          </Text>

          <View style={styles.RadioContanier}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.languageOption,
                selectedValue === '1' && styles.selectedLanguageOption,
              ]}
              onPress={() => setSelectedValue('1')}
            >
              <RadioButton
                value="1"
                status={selectedValue === '1' ? 'checked' : 'unchecked'}
                onPress={() => setSelectedValue('1')}
                color="#2563EB"
              />

              <View style={styles.languageTitleContainer}>
                <Text style={styles.languageTitle}>React Native</Text>
                <Text style={styles.languageDescription}>
                  Cross-Platform mobile development
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.languageOption,
                selectedValue === '2' && styles.selectedLanguageOption,
              ]}
              onPress={() => setSelectedValue('2')}
            >
              <RadioButton
                value="2"
                status={selectedValue === '2' ? 'checked' : 'unchecked'}
                onPress={() => setSelectedValue('2')}
                color="#2563EB"
              />

              <View style={styles.languageTitleContainer}>
                <Text style={styles.languageTitle}>Java</Text>
                <Text style={styles.languageDescription}>
                  Popular, general-purpose programming language
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.languageOption,
                selectedValue === '3' && styles.selectedLanguageOption,
              ]}
              onPress={() => setSelectedValue('3')}
            >
              <RadioButton
                value="3"
                status={selectedValue === '3' ? 'checked' : 'unchecked'}
                onPress={() => setSelectedValue('3')}
                color="#2563EB"
              />

              <View style={styles.languageTitleContainer}>
                <Text style={styles.languageTitle}>HTML and CSS</Text>
                <Text style={styles.languageDescription}>
                  Structure and style web pages
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.processContainer}>
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              onPress={processSelection}
            >
              <Text style={styles.primaryButtonText}>Show My choice</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('ListSkills')}
            >
              <Text style={styles.primaryButtonText}>Add Skills</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.resultCard}>
            <Text style={styles.resultLabel}>Your Selection:</Text>


              <Text style={styles.resultLanguage} >
                {getLanguageName()}
              </Text>

            {iSelect !== 0 && 
            blockArray[iSelect] !== undefined && (
              <Image
                source={blockArray[iSelect]}
                style={styles.LanguageImage}
                resizeMode="contain"
              />
            )}
          </View>

          <View style={styles.resultContainer}>
            {iSelect === 1 && (
              <Text style={styles.resultText}>
                HTML is the foundation of web development.
              </Text>
            )}
            {iSelect === 2 && (
              <Text style={styles.resultText}>
                Java is a popular, general-purpose programming language.
              </Text>
            )}
            {iSelect === 3 && (
              <Text style={styles.resultText}>
                HTML and CSS work together to structure and style web pages.
              </Text>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function ListSkills({ navigation }: { navigation: any }) {
  const [skillInput, setSkillInput] = useState('');
  const [txtSkills, setSkills] = useState<string[]>([]);

  const removeSkillHandler = (index: number) => {
    setSkills((currentSkills) =>
      currentSkills.filter((skill, i) => i !== index)
    );
  };

  const renderSkills = () => {
    const arrOutput = [];

    for (let i = 0; i < txtSkills.length; i++) {
      arrOutput.push(
        <View key={i} style={styles.inputContainer}>
          <Text style={styles.skillText}>{txtSkills[i]}</Text>

          <TouchableOpacity
            onPress={() => removeSkillHandler(i)}
            style={styles.deleteButton}
          >
            <Text style={styles.deleteButtonText}>Remove</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return arrOutput;
  };

  const addSkill = () => {
    if (skillInput.trim() === '') {
      return;
    }

    setSkills([...txtSkills, skillInput]);
    setSkillInput('');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
    <StatusBar style="light" />
      
        <ScrollView
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.skillsScroll}>
          <View style={styles.appContainer}>
          <View style={styles.bannerContainer}>
            <Image
              style={styles.bannerImage}
              source={require('./Images/ReactNative.png')}
              resizeMode="cover"
            />
            <View style={styles.bannerOverlay}>
              <Text style={styles.bannerTitle}>My Skills</Text>
              <Text style={styles.bannerSubtitle}>
                Build your programming profile.
              </Text>
            </View>
          </View>

          <View style={styles.addSkillCard}>
            <Text style={styles.sectionTitle}>
              Enter a programming language or technology you know.
            </Text>
            <Text style={styles.sectionSubtitle}>
              Add as many as you like, then remove any you change your mind about.
            </Text>
            <TextInput
              style={styles.skillInput}
              placeholder="e.g. Java, Python, SQL..."
              placeholderTextColor="#94A3B8"
              onChangeText={(newText) => setSkillInput(newText)}
              value={skillInput}
            />
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              onPress={addSkill}
            >
              <Text style={styles.primaryButtonText}>+ Add Skill</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.skillListSection}>
            <View style={styles.skill}>
              <View>
                <Text style={styles.sectionTitle}>My Skills</Text>
                <Text style={styles.sectionSubtitle}>
                  Technologies you have added to your profile.
                </Text>
              </View>
              <View style={styles.skillCounter}>
                <Text style={styles.skillCounterText}>
                  {txtSkills.length}
                </Text>
              </View>
            </View>
          </View>

          {renderSkills()}
           </View> 
        </ScrollView>
      </SafeAreaView>
   
  );
}

// =====================================================================
// MENU MANAGER SCREENS
// =====================================================================

// ---------- Menu List screen (view, search, filter, edit, delete) ----------
function MenuListScreen({
  navigation,
  menuItems,
  deleteMenuItem,
}: {
  navigation: any;
  menuItems: MenuItem[];
  deleteMenuItem: (itemId: string) => void;
}) {
  const [searchText, setSearchText] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');

  const visibleItems = filterMenuItems(menuItems, searchText, courseFilter);
  const isFiltering = searchText.trim() !== '' || courseFilter !== 'All';

  const clearSearchAndFilter = () => {
    setSearchText('');
    setCourseFilter('All');
  };

  const confirmDelete = (item: MenuItem) => {
    confirmAction(
      'Delete Menu Item',
      `Are you sure you want to delete ${item.dishName}?`,
      'Delete',
      () => {
        deleteMenuItem(item.id);
        showMessage('Menu Item Deleted', `${item.dishName} has been deleted.`);
      }
    );
  };

  const renderMenuItem = ({ item }: { item: MenuItem }) => (
    <MenuCard
      item={item}
      onEdit={() => navigation.navigate('EditMenuItem', { item })}
      onDelete={() => confirmDelete(item)}
    />
  );

  const menuHeader = (
    <View>
      <View style={[styles.bannerContainer, styles.menuBannerBackground]}>
        <Text style={styles.menuBannerEmoji}>🍽️</Text>
        <View style={styles.bannerOverlay}>
          <Text style={styles.bannerTitle}>Christoffel's Menu</Text>
          <Text style={styles.bannerSubtitle}>
            Add, edit and organise your dishes.
          </Text>
        </View>
      </View>

      <View style={styles.skillListSection}>
        <View style={styles.skill}>
          <View style={styles.menuHeaderText}>
            <Text style={styles.sectionTitle}>Menu Items</Text>
            <Text style={styles.sectionSubtitle}>
              Every dish currently on the menu.
            </Text>
          </View>
          <View style={styles.skillCounter}>
            <Text style={styles.skillCounterText}>{menuItems.length}</Text>
          </View>
        </View>
      </View>

      <View style={styles.menuFilterPanel}>
        <TextInput
          style={styles.menuSearchInput}
          placeholder="Search dishes by name"
          placeholderTextColor="#94A3B8"
          value={searchText}
          onChangeText={(newText) => setSearchText(newText)}
        />

        <View style={styles.menuChipRow}>
          {['All', ...COURSES].map((course) => (
            <TouchableOpacity
              key={course}
              activeOpacity={0.8}
              style={[
                styles.menuChip,
                courseFilter === course && styles.menuChipSelected,
              ]}
              onPress={() => setCourseFilter(course)}
            >
              <Text
                style={[
                  styles.menuChipText,
                  courseFilter === course && styles.menuChipTextSelected,
                ]}
              >
                {course}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {isFiltering && (
          <View style={styles.menuResultsRow}>
            <Text style={styles.menuResultsText}>
              Showing {visibleItems.length} of {menuItems.length} dishes
            </Text>
            <TouchableOpacity onPress={clearSearchAndFilter}>
              <Text style={styles.menuClearLink}>Clear search and filter</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );

  const menuEmpty = (
    <View style={styles.menuEmptyCard}>
      <Text style={styles.menuEmptyTitle}>
        {menuItems.length === 0 ? 'No dishes yet' : 'No matching dishes'}
      </Text>
      <Text style={styles.menuEmptyText}>
        {menuItems.length === 0
          ? 'Your menu is empty. Tap "Add Menu Item" below to add your first dish.'
          : 'Nothing on the menu matches your search or filter.'}
      </Text>
      {menuItems.length > 0 && (
        <TouchableOpacity
          style={styles.menuEmptyButton}
          onPress={clearSearchAndFilter}
        >
          <Text style={styles.menuSecondaryButtonText}>
            Clear search and filter
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <FlatList
        data={visibleItems}
        keyExtractor={(item) => item.id}
        renderItem={renderMenuItem}
        ListHeaderComponent={menuHeader}
        ListEmptyComponent={menuEmpty}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.menuListContent}
        showsVerticalScrollIndicator={false}
      />
      <View style={styles.menuBottomBar}>
        <View style={styles.menuBottomCell}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('AddMenuItem')}
          >
            <Text style={styles.primaryButtonText}>+ Add Menu Item</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.menuBottomCell}>
          <TouchableOpacity
            style={styles.menuSecondaryButton}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('MenuStats')}
          >
            <Text style={styles.menuSecondaryButtonText}>Statistics</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

// ---------- Add Menu Item screen ----------
function AddMenuItemScreen({
  navigation,
  menuItems,
  addMenuItem,
}: {
  navigation: any;
  menuItems: MenuItem[];
  addMenuItem: (item: MenuItem) => void;
}) {
  return (
    <MenuItemForm
      menuItems={menuItems}
      title="Dish details"
      subtitle="Fill in every field to add a new item to the menu."
      submitLabel="Save Menu Item"
      onCancel={() => navigation.goBack()}
      onSubmit={(newItem) => {
        addMenuItem(newItem);
        showMessage(
          'Dish added!',
          `"${newItem.dishName}" has been added to the menu.`,
          () => navigation.navigate('MenuList')
        );
      }}
    />
  );
}

// ---------- Edit Menu Item screen ----------
function EditMenuItemScreen({
  navigation,
  route,
  menuItems,
  updateMenuItem,
}: {
  navigation: any;
  route: any;
  menuItems: MenuItem[];
  updateMenuItem: (item: MenuItem) => void;
}) {
  const selectedItem: MenuItem = route.params.item;

  return (
    <MenuItemForm
      initialItem={selectedItem}
      menuItems={menuItems}
      title="Edit Dish Details"
      subtitle="Change the information below and save your changes."
      submitLabel="Save Changes"
      onCancel={() => navigation.goBack()}
      onSubmit={(updatedItem) => {
        updateMenuItem(updatedItem);
        showMessage(
          'Menu Item Updated',
          `${updatedItem.dishName} has been updated successfully.`,
          () => navigation.goBack()
        );
      }}
    />
  );
}

// ---------- Statistics screen ----------
function MenuStatsScreen({ menuItems }: { menuItems: MenuItem[] }) {
  const stats = calculateMenuStats(menuItems);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.menuStatsScroll}>
        <Text style={styles.sectionTitle}>Menu overview</Text>
        <Text style={styles.sectionSubtitle}>
          A summary of every dish currently on the menu.
        </Text>

        {stats.totalItems === 0 ? (
          <View style={styles.menuEmptyCard}>
            <Text style={styles.menuEmptyTitle}>No statistics yet</Text>
            <Text style={styles.menuEmptyText}>
              Add some dishes to see the total, the average price and the number
              of dishes in each course.
            </Text>
          </View>
        ) : (
          <View>
            <View style={styles.menuStatRow}>
              <StatCard label="Total dishes" value={String(stats.totalItems)} />
              <StatCard
                label="Average price"
                value={formatPrice(stats.averagePrice)}
              />
            </View>

            <View style={styles.menuStatsPanel}>
              <Text style={styles.menuStatsPanelTitle}>Dishes per course</Text>
              {COURSES.map((course) => (
                <View key={course} style={styles.menuCourseRow}>
                  <Text style={styles.menuCourseName}>{course}</Text>
                  <Text style={styles.menuCourseCount}>
                    {stats.courseCounts[course]}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  mainPicture: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 30,
  },

  BannerImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },

  ViewImage: {
    width: 300,
    height: 200,
    resizeMode: 'contain',
  },

  WelcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    margin: 20,
  },

  textInput: {
    borderWidth: 1,
    borderColor: '#0a0101',
    borderRadius: 8,
    padding: 12,
    margin: 10,
    fontSize: 16,
  },

  errorText: {
    color: '#DC2626',
    textAlign: 'center',
    fontSize: 16,
    margin: 10,
    fontWeight: '600',
  },

  buttonContainer: {
    margin: 10,
  },

  detailText: {
    fontSize: 20,
    margin: 10,
    padding: 5,
  },

  questionText: {
    fontSize: 18,
    fontWeight: 'bold',
    margin: 15,
  },

  processContainer: {
    padding: 20,
    alignItems: 'center',
  },

  imageContainer: {
    alignItems: 'center',
    margin: 20,
  },

  resultContainer: {
    padding: 20,
    alignItems: 'center',
  },

  resultText: {
    fontSize: 17,
    textAlign: 'center',
    fontWeight: 'bold',
  },

  inputContainer: {
    padding: 10,
  },

  skillsContainer: {
    padding: 20,
  },

  skillText: {
    fontSize: 18,
    padding: 12,
    marginVertical: 5,
    borderWidth: 1,
    borderRadius: 8,
  },

  deleteButton: {
    backgroundColor: '#ff4444',
    padding: 5,
    borderRadius: 5,
  },

  deleteButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },

  logoCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },

  logoImage: {
    width: 125,
    height: 125,
    resizeMode: 'contain',
  },

  welcomeTitle: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '600',
  },

  welcomeSubtitle: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '600',
    color: 'hsl(221, 83%, 49%)',
  },

  description: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    color: '#647488',
  },

  modernInput: {
    height: 52,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },

  inputWrapper: {
    marginBottom: 18,
  },

  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },

  greetingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },

  avatarCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },

  avatarText: {
    fontSize: 30,
    fontWeight: '800',
    color: '#2563EB',
  },

  RadioContanier: {
    marginHorizontal: 15,
    marginTop: 10,
  },

  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  selectedLanguageOption: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
    borderWidth: 2,
  },
  languageTitleContainer: {
    flex: 1,
    marginLeft: 5,
  },
  languageTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
  },
  languageDescription: {
    fontSize: 12,
    color: '#647488',
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
    width: '100%',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  resultLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  resultLanguage: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2563EB',
    marginTop: 5,
    marginBottom: 15,
  },
  LanguageImage: {
    width: 280,
    height: 220,
    borderRadius: 15,
    resizeMode: 'contain',
    marginBottom: 15,
  },
  bannerContainer: {
    height: 220,
    position: 'relative',
    overflow: 'hidden',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },
  bannerSubtitle: {
    color: '#E2E8F0',
    fontSize: 16,
    marginTop: 4,
  },
  addSkillCard: {
    backgroundColor: '#FFFFFF',
    margin: 18,
    marginBottom: 5,
    padding: 20,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  skillInput: {
    height: 52,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: '#CBD5E1',
    paddingHorizontal: 15,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    marginTop: 12,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#647488',
    marginTop: 4,
    marginBottom: 16,
  },
  skillListSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 18,
    marginBottom:10,
  },
  skillCounter: {
    width:45,
    height:45,
    borderRadius:23,
    backgroundColor:'#838fa8',
    justifyContent:'center',
    alignItems:'center',
  },
  skillCounterText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2563EB',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  skillsScroll: {
    paddingBottom: 20,
  },
  appContainer: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },  
  skill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  Skills: {
    fontSize: 18,
    padding: 12,
    marginVertical: 5,
    borderWidth: 1,
    borderRadius: 8,
  },

  // =====================================================================
  // Menu Manager styles
  // =====================================================================
  menuBannerBackground: {
    backgroundColor: '#1E3A8A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuBannerEmoji: {
    fontSize: 64,
    marginBottom: 40,
  },
  menuHeaderText: {
    flex: 1,
  },
  menuListContent: {
    paddingBottom: 20,
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    marginBottom: 12,
    padding: 18,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  menuCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuCardName: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginRight: 10,
  },
  menuCardPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: '#2563EB',
  },
  menuCardCourse: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  menuCardDescription: {
    fontSize: 14,
    color: '#647488',
    lineHeight: 20,
    marginTop: 8,
  },

  menuActionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  editMenuButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 8,
    marginRight: 8,
  },
  deleteMenuButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  menuActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  cancelMenuButton: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  cancelMenuButtonText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
  menuEmptyCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  menuEmptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  menuEmptyText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    color: '#647488',
  },
  menuEmptyButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  menuBottomBar: {
    flexDirection: 'row',
    gap: 10,
    padding: 18,
    paddingBottom: 6,
    backgroundColor: '#F1F5F9',
  },
  menuBottomCell: {
    flex: 1,
  },
  menuSecondaryButton: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#2563EB',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
    width: '100%',
  },
  menuSecondaryButtonText: {
    color: '#2563EB',
    fontSize: 16,
    fontWeight: '700',
  },

  // Search and filter
  menuFilterPanel: {
    marginHorizontal: 18,
    marginBottom: 12,
  },
  menuSearchInput: {
    height: 46,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },
  menuChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  menuChip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  menuChipSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  menuChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  menuChipTextSelected: {
    color: '#FFFFFF',
  },
  menuResultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  menuResultsText: {
    fontSize: 13,
    color: '#647488',
    fontWeight: '600',
  },
  menuClearLink: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '700',
  },

  // Statistics
  menuStatsScroll: {
    padding: 18,
  },
  menuStatRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  menuStatCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  menuStatValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2563EB',
  },
  menuStatLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#647488',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  menuStatsPanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  menuStatsPanelTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  menuCourseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  menuCourseName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  menuCourseCount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2563EB',
  },

  menuFormScroll: {
    paddingBottom: 20,
  },
  menuFormCard: {
    marginBottom: 18,
  },
  menuMultilineInput: {
    height: 100,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  menuInputError: {
    borderColor: '#DC2626',
    borderWidth: 2,
  },
  menuFieldError: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
  },
  menuErrorBanner: {
    color: '#DC2626',
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 10,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 18,
  },
  courseOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  selectedCourseOption: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
    borderWidth: 2,
  },
  courseTitleContainer: {
    flex: 1,
    marginLeft: 5,
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
  },
  courseDescription: {
    fontSize: 12,
    color: '#647488',
  },
});