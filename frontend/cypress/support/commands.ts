/// <reference types="cypress" />

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Login as a specific user role
       * @example cy.login('admin@example.com', '12345678')
       */
      login(email: string, password: string): Chainable<void>;
      
      /**
       * Wait for API response
       * @example cy.waitForApi('GET', '/courses')
       */
      waitForApi(method: string, url: string): Chainable<void>;
    }
  }
}

Cypress.Commands.add('login', (email: string, password: string) => {
  cy.visit('/login');
  cy.get('input[type="email"]').clear().type(email);
  cy.get('input[type="password"]').clear().type(password);
  cy.get('button[type="submit"]').click();
  // Wait for redirect after login (could go to student-dashboard or ta-dashboard)
  cy.url({ timeout: 10000 }).should('not.include', '/login');
  // Wait for auth to be set
  cy.window().its('localStorage').should('have.property', 'auth_token');
  // Wait a bit for the redirect to complete based on role
  cy.wait(1000);
});

Cypress.Commands.add('waitForApi', (method: string, url: string) => {
  cy.intercept(method, url).as('apiCall');
  cy.wait('@apiCall');
});

export {};
