/** Starter roadmaps. Sent to the API as one tree, so a template is created whole or not at all. */
export const TEMPLATES = [
  {
    title: 'Java backend developer',
    description: 'From core Java to a Spring Boot service in Docker.',
    weeks: 16,
    subjects: {
      'Core Java': ['OOP, classes and interfaces', 'Collections framework', 'Generics and enums', 'Exception handling', 'Streams and lambdas'],
      'Databases and persistence': ['SQL and PostgreSQL', 'JDBC fundamentals', 'Hibernate ORM', 'Spring Data JPA'],
      Spring: ['Spring core and dependency injection', 'Spring Boot web', 'REST API design and validation', 'Spring Security and JWT'],
      Delivery: ['Docker and containers', 'Maven builds', 'Testing with JUnit and Mockito'],
    },
  },
  {
    title: 'React frontend developer',
    description: 'From HTML and CSS to a complete single-page application.',
    weeks: 12,
    subjects: {
      'Web fundamentals': ['Semantic HTML and accessibility', 'CSS flexbox and grid', 'Responsive layout'],
      JavaScript: ['Modern JavaScript and modules', 'Async JavaScript and promises', 'JavaScript DOM and fetch'],
      React: ['React components, props and state', 'React hooks', 'React Router', 'React context and state management', 'Calling REST APIs from React'],
    },
  },
  {
    title: 'Full stack web development',
    description: 'React on the front, Spring Boot and PostgreSQL behind it.',
    weeks: 20,
    subjects: {
      'React client': ['React components and styling', 'React routing and protected routes', 'React forms and state'],
      'Spring Boot services': ['Spring Boot controllers, services, repositories', 'Spring Security and JWT', 'PostgreSQL data modelling'],
      'Putting it together': ['Documenting a REST API', 'Docker and containers', 'Deployment and CI/CD'],
    },
  },
];

export const topicCount = (t) => Object.values(t.subjects).flat().length;

export function templateRequest(t, targetDate) {
  return {
    title: t.title,
    description: t.description,
    targetDate,
    subjects: Object.entries(t.subjects).map(([title, topics]) => ({ title, topics: topics.map((title) => ({ title })) })),
  };
}
