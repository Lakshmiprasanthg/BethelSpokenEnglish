/**
 * gallery-init.js
 * Initialises the CircularGallery in the gallery section using local assets.
 */
import { mountCircularGallery } from './CircularGallery.js';

const ITEMS = [
  {
    image: 'Assets/classroom/class1.jpeg',
    name: 'Classroom',
    description: 'Interactive classroom session focused on spoken English practice.',
  },
  {
    image: 'Assets/classroom/class2.jpeg',
    name: 'Interactive',
    description: 'Student-led interactive learning activity with live communication drills.',
  },
  {
    image: 'Assets/classroom/class3.jpeg',
    name: 'Group Study',
    description: 'Collaborative group study session for confidence and fluency building.',
  },
  {
    image: 'Assets/blog/act5.jpeg',
    name: 'Activities',
    description: 'Fun classroom activity designed to improve vocabulary and pronunciation.',
  },
  {
    image: 'Assets/blog/act6.jpeg',
    name: 'Practice',
    description: 'Practical language exercise where students apply speaking skills actively.',
  },
  {
    image: 'Assets/blog/act7.jpeg',
    name: 'Engagement',
    description: 'High-energy participation moment during a spoken English interaction task.',
  },
  {
    image: 'Assets/blog/activity 3.jpeg',
    name: 'Creative',
    description: 'Creative communication session using roleplay and conversation activities.',
  },
  {
    image: 'Assets/blog/activity1.jpeg',
    name: 'Word Games',
    description: 'Word game challenge to make spoken English learning enjoyable and effective.',
  },
  {
    image: 'Assets/blog/activity2.jpeg',
    name: 'Team Activity',
    description: 'Team-based activity helping students speak clearly in social situations.',
  },
  {
    image: 'Assets/blog/activity4.jpeg',
    name: 'Hands-On',
    description: 'Hands-on learning moment where students practice real-time conversations.',
  },
  {
    image: 'Assets/camps/camp1.jpeg',
    name: 'Camp',
    description: 'English camp session with outdoor speaking games and confidence training.',
  },
  {
    image: 'Assets/camps/camp2.jpeg',
    name: 'Camp Activity',
    description: 'Group camp activity encouraging natural spoken English in fun settings.',
  },
].map(item => ({ ...item, text: item.name }));

const mount = document.getElementById('circularGalleryMount');
if (mount) {
  mountCircularGallery(mount, {
    items:        ITEMS,
    bend:         3,
    textColor:    '#f2ece2',
    borderRadius: 0.05,
    scrollSpeed:  2,
    scrollEase:   0.03,
  });
}
