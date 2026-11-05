import { defineCollection } from 'astro:content';
import { casesLoader, libLoader, overviewLoader, courseMetaLoader, lessonsLoader } from './lib/cases-loader';

const cases = defineCollection({ loader: casesLoader });
const libFiles = defineCollection({ loader: libLoader });
const overview = defineCollection({ loader: overviewLoader });
const course = defineCollection({ loader: courseMetaLoader });
const lessonData = defineCollection({ loader: lessonsLoader });

export const collections = { cases, libFiles, overview, course, lessonData };
