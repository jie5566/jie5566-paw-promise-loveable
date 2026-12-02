/**
 * Every route path lives here so links never hard-code URLs.
 *
 * Path A: Welcome → About you → Memory Echo → My Paw Promise
 * Path B: Welcome → Dogs → Dog → About you → Memory Echo → My Paw Promise
 */
export const paths = {
  welcome: '/',
  dogs: '/dogs',
  dog: (id: string) => `/dogs/${id}`,
  aboutYou: '/about-you',
  memoryEcho: '/memory-echo',
  promise: '/my-promise',
  sources: '/sources',
} as const;
