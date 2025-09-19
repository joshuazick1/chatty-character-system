import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCharacters } from '../hooks/useCharacters';
import { LegacyCreateCharacterData } from '../services/characterService';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const CharacterCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const { createCharacter, loading, error, clearError } = useCharacters();

  const [formData, setFormData] = useState<LegacyCreateCharacterData>({
    name: '',
    age: 25,
    gender: '',
    occupation: '',
    personality: '',
    background: '',
    physical: {
      height: 170,
      weight: 70,
      hairColor: '',
      eyeColor: '',
      skinTone: '',
      build: '',
    },
    psychological: {
      traits: [],
      motivations: [],
      fears: [],
      quirks: [],
    },
    relationships: [],
    health: {
      conditions: [],
      injuries: [],
      allergies: [],
    },
    skills: [],
  });

  const [currentSection, setCurrentSection] = useState(0);
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});
  const [aiSuggestions, setAiSuggestions] = useState<{[key: string]: string}>({});
  const [isGenerating, setIsGenerating] = useState(false);

  const sections = [
    { id: 'basic', title: 'Basic Information', icon: '👤' },
    { id: 'physical', title: 'Physical Characteristics', icon: '🏃' },
    { id: 'personality', title: 'Personality & Psychology', icon: '🧠' },
    { id: 'background', title: 'Background & Relationships', icon: '📖' },
    { id: 'health', title: 'Health & Skills', icon: '⚕️' },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name.includes('.')) {
      const [section, field] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section as keyof LegacyCreateCharacterData],
          [field]: value,
        },
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value,
      }));
    }

    // Clear validation error for this field
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleArrayInputChange = (section: keyof LegacyCreateCharacterData, field: string, value: string) => {
    const array = value.split(',').map(item => item.trim()).filter(item => item);
    setFormData((prev: LegacyCreateCharacterData) => ({
      ...prev,
      [section]: {
        ...prev[section as keyof LegacyCreateCharacterData],
        [field]: array,
      },
    }));
  };

  const handleRelationshipChange = (index: number, field: string, value: string) => {
    setFormData((prev: LegacyCreateCharacterData) => ({
      ...prev,
      relationships: prev.relationships.map((rel, i) =>
        i === index ? { ...rel, [field]: value } : rel
      ),
    }));
  };

  const addRelationship = () => {
    setFormData((prev: LegacyCreateCharacterData) => ({
      ...prev,
      relationships: [...prev.relationships, { name: '', type: '', description: '' }],
    }));
  };

  const removeRelationship = (index: number) => {
    setFormData((prev: LegacyCreateCharacterData) => ({
      ...prev,
      relationships: prev.relationships.filter((_, i) => i !== index),
    }));
  };

  const validateCurrentSection = () => {
    const errors: {[key: string]: string} = {};

    switch (currentSection) {
      case 0: // Basic Information
        if (!formData.name.trim()) errors.name = 'Name is required';
        if (!formData.age || formData.age < 1 || formData.age > 150) errors.age = 'Age must be between 1 and 150';
        if (!formData.gender.trim()) errors.gender = 'Gender is required';
        break;
      case 1: // Physical Characteristics
        if (!formData.physical.hairColor.trim()) errors['physical.hairColor'] = 'Hair color is required';
        if (!formData.physical.eyeColor.trim()) errors['physical.eyeColor'] = 'Eye color is required';
        if (!formData.physical.skinTone.trim()) errors['physical.skinTone'] = 'Skin tone is required';
        if (!formData.physical.build.trim()) errors['physical.build'] = 'Build is required';
        break;
      case 2: // Personality & Psychology
        if (!formData.personality.trim()) errors.personality = 'Personality description is required';
        break;
      case 3: // Background & Relationships
        if (!formData.background.trim()) errors.background = 'Background is required';
        break;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentSection()) {
      const nextSection = Math.min(currentSection + 1, sections.length - 1);
      setCurrentSection(nextSection);
      // Generate AI suggestions for the next section
      if (nextSection > currentSection) {
        generateAISuggestions(nextSection);
      }
    }
  };

  const handlePrevious = () => {
    setCurrentSection(prev => Math.max(prev - 1, 0));
  };

  const generateAISuggestions = async (section: number) => {
    setIsGenerating(true);
    try {
      // Simulate AI suggestions based on current form data
      const suggestions: {[key: string]: string} = {};

      switch (section) {
        case 1: // Physical characteristics
          if (formData.age && formData.gender) {
            suggestions.height = formData.age > 18 ? '170-185' : '150-170';
            suggestions.weight = formData.age > 18 ? '60-85' : '40-65';
            suggestions.build = formData.age > 18 ? 'athletic' : 'slender';
          }
          break;
        case 2: // Personality
          if (formData.occupation) {
            suggestions.personality = `${formData.occupation} typically exhibit traits like dedication, analytical thinking, and attention to detail.`;
          }
          break;
        case 3: // Background
          if (formData.name && formData.age) {
            suggestions.background = `${formData.name} grew up in a ${Math.random() > 0.5 ? 'urban' : 'rural'} environment and developed a passion for ${['technology', 'arts', 'sports', 'science'][Math.floor(Math.random() * 4)]}.`;
          }
          break;
      }

      setAiSuggestions(suggestions);
    } catch (error) {
      console.error('AI suggestion error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentSection()) return;

    try {
      clearError();
      // Convert legacy form data to backend's expected CharacterCreationRequest format
      const convertedData = {
        basicInfo: {
          name: formData.name,
          age: formData.age,
          gender: formData.gender,
        },
        physicalProfile: {
          build: (formData.physical.build === 'slender' ? 'ectomorph' :
                  formData.physical.build === 'athletic' ? 'mesomorph' :
                  formData.physical.build === 'stocky' || formData.physical.build === 'heavy' ? 'endomorph' :
                  'custom') as 'ectomorph' | 'mesomorph' | 'endomorph' | 'custom',
          heightRange: {
            min: Math.max(50, formData.physical.height - 10),
            max: Math.min(300, formData.physical.height + 10)
          },
          fitness: 'moderate' as const, // Default fitness level
        },
        personality: {
          style: formData.personality,
          traits: formData.psychological.traits,
        },
        background: {
          occupation: formData.occupation,
          lifestyle: formData.background,
          medicalHistory: {
            injuries: formData.health.injuries,
            conditions: formData.health.conditions,
            adaptations: [],
          },
        },
      };

      const newCharacter = await createCharacter(convertedData);
      navigate(`/characters/${newCharacter.id}`);
    } catch (err) {
      // Error is handled by the hook
    }
  };

  const renderBasicInfo = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Character Name *
          </label>
          <input
            type="text"
            name="name"
            id="name"
            value={formData.name}
            onChange={handleInputChange}
            className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
              validationErrors.name ? 'border-red-300' : ''
            }`}
            placeholder="Enter character name"
          />
          {validationErrors.name && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.name}</p>
          )}
        </div>
        <div>
          <label htmlFor="age" className="block text-sm font-medium text-gray-700">
            Age *
          </label>
          <input
            type="number"
            name="age"
            id="age"
            value={formData.age}
            onChange={handleInputChange}
            min="1"
            max="150"
            className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
              validationErrors.age ? 'border-red-300' : ''
            }`}
          />
          {validationErrors.age && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.age}</p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
            Gender *
          </label>
          <select
            name="gender"
            id="gender"
            value={formData.gender}
            onChange={handleInputChange}
            className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
              validationErrors.gender ? 'border-red-300' : ''
            }`}
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="non-binary">Non-binary</option>
            <option value="other">Other</option>
          </select>
          {validationErrors.gender && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.gender}</p>
          )}
        </div>
        <div>
          <label htmlFor="occupation" className="block text-sm font-medium text-gray-700">
            Occupation
          </label>
          <input
            type="text"
            name="occupation"
            id="occupation"
            value={formData.occupation}
            onChange={handleInputChange}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Software Engineer, Artist, Teacher"
          />
        </div>
      </div>
    </div>
  );

  const renderPhysicalCharacteristics = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="physical.height" className="block text-sm font-medium text-gray-700">
            Height (cm)
          </label>
          <input
            type="number"
            name="physical.height"
            id="physical.height"
            value={formData.physical.height}
            onChange={handleInputChange}
            min="50"
            max="250"
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          />
        </div>
        <div>
          <label htmlFor="physical.weight" className="block text-sm font-medium text-gray-700">
            Weight (kg)
          </label>
          <input
            type="number"
            name="physical.weight"
            id="physical.weight"
            value={formData.physical.weight}
            onChange={handleInputChange}
            min="20"
            max="300"
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="physical.hairColor" className="block text-sm font-medium text-gray-700">
            Hair Color *
          </label>
          <input
            type="text"
            name="physical.hairColor"
            id="physical.hairColor"
            value={formData.physical.hairColor}
            onChange={handleInputChange}
            className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
              validationErrors['physical.hairColor'] ? 'border-red-300' : ''
            }`}
            placeholder="e.g., Brown, Black, Blonde"
          />
          {validationErrors['physical.hairColor'] && (
            <p className="mt-1 text-sm text-red-600">{validationErrors['physical.hairColor']}</p>
          )}
        </div>
        <div>
          <label htmlFor="physical.eyeColor" className="block text-sm font-medium text-gray-700">
            Eye Color *
          </label>
          <input
            type="text"
            name="physical.eyeColor"
            id="physical.eyeColor"
            value={formData.physical.eyeColor}
            onChange={handleInputChange}
            className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
              validationErrors['physical.eyeColor'] ? 'border-red-300' : ''
            }`}
            placeholder="e.g., Blue, Brown, Green"
          />
          {validationErrors['physical.eyeColor'] && (
            <p className="mt-1 text-sm text-red-600">{validationErrors['physical.eyeColor']}</p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="physical.skinTone" className="block text-sm font-medium text-gray-700">
            Skin Tone *
          </label>
          <input
            type="text"
            name="physical.skinTone"
            id="physical.skinTone"
            value={formData.physical.skinTone}
            onChange={handleInputChange}
            className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
              validationErrors['physical.skinTone'] ? 'border-red-300' : ''
            }`}
            placeholder="e.g., Fair, Medium, Olive"
          />
          {validationErrors['physical.skinTone'] && (
            <p className="mt-1 text-sm text-red-600">{validationErrors['physical.skinTone']}</p>
          )}
        </div>
        <div>
          <label htmlFor="physical.build" className="block text-sm font-medium text-gray-700">
            Build *
          </label>
          <select
            name="physical.build"
            id="physical.build"
            value={formData.physical.build}
            onChange={handleInputChange}
            className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
              validationErrors['physical.build'] ? 'border-red-300' : ''
            }`}
          >
            <option value="">Select build</option>
            <option value="slender">Slender</option>
            <option value="athletic">Athletic</option>
            <option value="average">Average</option>
            <option value="stocky">Stocky</option>
            <option value="heavy">Heavy</option>
          </select>
          {validationErrors['physical.build'] && (
            <p className="mt-1 text-sm text-red-600">{validationErrors['physical.build']}</p>
          )}
        </div>
      </div>
    </div>
  );

  const renderPersonality = () => (
    <div className="space-y-6">
      <div>
        <label htmlFor="personality" className="block text-sm font-medium text-gray-700">
          Personality Description *
        </label>
        <textarea
          name="personality"
          id="personality"
          rows={4}
          value={formData.personality}
          onChange={handleInputChange}
          className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
            validationErrors.personality ? 'border-red-300' : ''
          }`}
          placeholder="Describe your character's personality, temperament, and general demeanor..."
        />
        {validationErrors.personality && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.personality}</p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="traits" className="block text-sm font-medium text-gray-700">
            Personality Traits
          </label>
          <input
            type="text"
            name="traits"
            id="traits"
            value={formData.psychological.traits.join(', ')}
            onChange={(e) => handleArrayInputChange('psychological', 'traits', e.target.value)}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Confident, Creative, Stubborn"
          />
          <p className="mt-1 text-sm text-gray-500">Separate traits with commas</p>
        </div>
        <div>
          <label htmlFor="motivations" className="block text-sm font-medium text-gray-700">
            Motivations
          </label>
          <input
            type="text"
            name="motivations"
            id="motivations"
            value={formData.psychological.motivations.join(', ')}
            onChange={(e) => handleArrayInputChange('psychological', 'motivations', e.target.value)}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Success, Family, Adventure"
          />
          <p className="mt-1 text-sm text-gray-500">Separate motivations with commas</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="fears" className="block text-sm font-medium text-gray-700">
            Fears & Phobias
          </label>
          <input
            type="text"
            name="fears"
            id="fears"
            value={formData.psychological.fears.join(', ')}
            onChange={(e) => handleArrayInputChange('psychological', 'fears', e.target.value)}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Heights, Failure, Darkness"
          />
          <p className="mt-1 text-sm text-gray-500">Separate fears with commas</p>
        </div>
        <div>
          <label htmlFor="quirks" className="block text-sm font-medium text-gray-700">
            Quirks & Habits
          </label>
          <input
            type="text"
            name="quirks"
            id="quirks"
            value={formData.psychological.quirks.join(', ')}
            onChange={(e) => handleArrayInputChange('psychological', 'quirks', e.target.value)}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Collects stamps, Always late, Loves puns"
          />
          <p className="mt-1 text-sm text-gray-500">Separate quirks with commas</p>
        </div>
      </div>
    </div>
  );

  const renderBackground = () => (
    <div className="space-y-6">
      <div>
        <label htmlFor="background" className="block text-sm font-medium text-gray-700">
          Background Story *
        </label>
        <textarea
          name="background"
          id="background"
          rows={6}
          value={formData.background}
          onChange={handleInputChange}
          className={`mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
            validationErrors.background ? 'border-red-300' : ''
          }`}
          placeholder="Describe your character's background, upbringing, and life experiences..."
        />
        {validationErrors.background && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.background}</p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-medium text-gray-700">Key Relationships</h4>
          <button
            type="button"
            onClick={addRelationship}
            className="inline-flex items-center px-3 py-1 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Add Relationship
          </button>
        </div>
        <div className="space-y-4">
          {formData.relationships.map((relationship: any, index: number) => (
            <div key={index} className="border border-gray-200 rounded-md p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Name
                  </label>
                  <input
                    type="text"
                    value={relationship.name}
                    onChange={(e) => handleRelationshipChange(index, 'name', e.target.value)}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="Relationship name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Type
                  </label>
                  <select
                    value={relationship.type}
                    onChange={(e) => handleRelationshipChange(index, 'type', e.target.value)}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="">Select type</option>
                    <option value="family">Family</option>
                    <option value="friend">Friend</option>
                    <option value="colleague">Colleague</option>
                    <option value="romantic">Romantic</option>
                    <option value="mentor">Mentor</option>
                    <option value="rival">Rival</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => removeRelationship(index)}
                    className="inline-flex items-center px-3 py-2 border border-red-300 rounded-md shadow-sm text-sm font-medium text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  value={relationship.description}
                  onChange={(e) => handleRelationshipChange(index, 'description', e.target.value)}
                  rows={2}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="Describe this relationship..."
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderHealthSkills = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div>
          <label htmlFor="conditions" className="block text-sm font-medium text-gray-700">
            Medical Conditions
          </label>
          <input
            type="text"
            name="conditions"
            id="conditions"
            value={formData.health.conditions.join(', ')}
            onChange={(e) => handleArrayInputChange('health', 'conditions', e.target.value)}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Asthma, Diabetes"
          />
          <p className="mt-1 text-sm text-gray-500">Separate conditions with commas</p>
        </div>
        <div>
          <label htmlFor="injuries" className="block text-sm font-medium text-gray-700">
            Injuries
          </label>
          <input
            type="text"
            name="injuries"
            id="injuries"
            value={formData.health.injuries.join(', ')}
            onChange={(e) => handleArrayInputChange('health', 'injuries', e.target.value)}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Broken arm, Scar on face"
          />
          <p className="mt-1 text-sm text-gray-500">Separate injuries with commas</p>
        </div>
        <div>
          <label htmlFor="allergies" className="block text-sm font-medium text-gray-700">
            Allergies
          </label>
          <input
            type="text"
            name="allergies"
            id="allergies"
            value={formData.health.allergies.join(', ')}
            onChange={(e) => handleArrayInputChange('health', 'allergies', e.target.value)}
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="e.g., Peanuts, Penicillin"
          />
          <p className="mt-1 text-sm text-gray-500">Separate allergies with commas</p>
        </div>
      </div>

      <div>
        <label htmlFor="skills" className="block text-sm font-medium text-gray-700">
          Skills & Abilities
        </label>
        <input
          type="text"
          name="skills"
          id="skills"
          value={formData.skills.join(', ')}
           onChange={(e) => handleArrayInputChange('skills', 'skills', e.target.value)}
          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          placeholder="e.g., Cooking, Programming, Public Speaking, Martial Arts"
        />
        <p className="mt-1 text-sm text-gray-500">Separate skills with commas</p>
      </div>
    </div>
  );

  const renderCurrentSection = () => {
    switch (currentSection) {
      case 0: return renderBasicInfo();
      case 1: return renderPhysicalCharacteristics();
      case 2: return renderPersonality();
      case 3: return renderBackground();
      case 4: return renderHealthSkills();
      default: return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="bg-white shadow rounded-lg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">Create New Character</h1>
          <p className="mt-1 text-sm text-gray-600">
            Build a detailed character profile for your conversations
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {sections.map((section, index) => (
              <div key={section.id} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                    index <= currentSection
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {index < currentSection ? '✓' : section.icon}
                </div>
                <span
                  className={`ml-2 text-sm font-medium ${
                    index <= currentSection ? 'text-blue-600' : 'text-gray-500'
                  }`}
                >
                  {section.title}
                </span>
                {index < sections.length - 1 && (
                  <div
                    className={`ml-4 w-12 h-0.5 ${
                      index < currentSection ? 'bg-blue-600' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* AI Suggestions Panel */}
        {Object.keys(aiSuggestions).length > 0 && (
          <div className="px-6 py-4 border-b border-gray-200 bg-blue-50">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-blue-900">AI Suggestions</h3>
              <button
                onClick={() => setAiSuggestions({})}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2">
              {Object.entries(aiSuggestions).map(([key, suggestion]) => (
                <div key={key} className="text-sm text-blue-800 bg-white p-2 rounded border">
                  <strong className="capitalize">{key.replace(/([A-Z])/g, ' $1')}:</strong> {suggestion}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-6">
            {error && (
              <ErrorMessage
                message={error}
                className="mb-6"
                onRetry={clearError}
                retryText="Dismiss"
              />
            )}

            {renderCurrentSection()}

            {/* Navigation */}
            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentSection === 0}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              <div className="flex items-center space-x-3">
                {currentSection < sections.length - 1 && (
                  <button
                    type="button"
                    onClick={() => generateAISuggestions(currentSection + 1)}
                    disabled={isGenerating}
                    className="inline-flex items-center px-4 py-2 border border-blue-300 rounded-md shadow-sm text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <LoadingSpinner size="sm" className="mr-2" />
                        Generating...
                      </>
                    ) : (
                      <>
                        🤖 Get AI Suggestions
                      </>
                    )}
                  </button>
                )}

                {currentSection < sections.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <LoadingSpinner size="sm" className="mr-2" />
                        Creating Character...
                      </>
                    ) : (
                      'Create Character'
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CharacterCreatePage;