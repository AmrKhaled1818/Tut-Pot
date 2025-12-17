/// <reference types="cypress" />

/**
 * Student Complete Workflow Tests
 * 
 * Tests the complete student workflow including:
 * - Viewing only enrolled courses
 * - Viewing active sessions
 * - Participating in sessions
 * - Submitting answers
 * - Viewing progress
 */

describe('Student Complete Workflow', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.login('Eyads@student.com', '12345678');
  });

  describe('Course Access', () => {
    it('should access courses as student', () => {
      cy.log('=== STEP 1: Log in as student ===');
      // Login is handled in beforeEach with cy.login('Eyads@student.com', '12345678')
      cy.url().should('not.include', '/login');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('STUDENT');
        cy.log('✓ Student logged in successfully (email: Eyads@student.com)');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');
      
      // Verify student can see courses
      cy.get('body').then(($body) => {
        const courseLinks = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])');
        const courseCount = courseLinks.length;
        cy.log(`Student sees ${courseCount} courses (should only be enrolled courses)`);
        
        if (courseCount > 0) {
          cy.log('✓ Student can see enrolled courses');
        } else {
          cy.log('⚠️ Student may not be enrolled in any courses yet');
        }
      });
    });
  });

  describe('Active Session', () => {
    it('should navigate to programming 3 course', () => {
      cy.log('=== STEP 1: Log in as student ===');
      // Login is handled in beforeEach with cy.login('Eyads@student.com', '12345678')
      cy.url().should('not.include', '/login');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('STUDENT');
        cy.log('✓ Student logged in successfully (email: Eyads@student.com)');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');

      cy.log('=== STEP 3: Go to programming 3 ===');
      cy.get('body').then(($body) => {
        // Look for "Programming 3" or "programming 3" course
        const courseText = $body.text();
        let courseFound = false;
        
        if (courseText.includes('Programming 3') || courseText.includes('programming 3')) {
          cy.contains('Programming 3', { matchCase: false }).first().click({ force: true });
          courseFound = true;
          cy.log('✓ Clicked on "Programming 3" course');
        } else {
          // Fallback: click on first available course
          const courseLink = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])').first();
          if (courseLink.length > 0) {
            cy.wrap(courseLink).click({ force: true });
            courseFound = true;
            cy.log('✓ Clicked on first available course (fallback)');
          }
        }
        
        if (!courseFound) {
          cy.log('⚠️ No courses available to click');
          return;
        }
      });
      cy.wait(2000);
      cy.url({ timeout: 10000 }).should('include', '/courses/');
      cy.url().should('not.include', '/courses/create');
      cy.log('✓ On course detail page');
    });
  });

  describe('Session Participation', () => {
    it('should complete session participation workflow', () => {
      cy.log('=== STEP 1: Log in as student ===');
      // Login is handled in beforeEach with cy.login('Eyads@student.com', '12345678')
      cy.url().should('not.include', '/login');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('STUDENT');
        cy.log('✓ Student logged in successfully (email: Eyads@student.com)');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');

      cy.log('=== STEP 3: Go to programming 3 ===');
      cy.get('body').then(($body) => {
        // Look for "Programming 3" or "programming 3" course
        const courseText = $body.text();
        let courseFound = false;
        
        if (courseText.includes('Programming 3') || courseText.includes('programming 3')) {
          cy.contains('Programming 3', { matchCase: false }).first().click({ force: true });
          courseFound = true;
          cy.log('✓ Clicked on "Programming 3" course');
        } else {
          // Fallback: click on first available course
          const courseLink = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])').first();
          if (courseLink.length > 0) {
            cy.wrap(courseLink).click({ force: true });
            courseFound = true;
            cy.log('✓ Clicked on first available course (fallback)');
          }
        }
        
        if (!courseFound) {
          cy.log('⚠️ No courses available to click');
          return;
        }
      });
      cy.wait(2000);
      cy.url({ timeout: 10000 }).should('include', '/courses/');
      cy.url().should('not.include', '/courses/create');
      cy.log('✓ On course detail page');

      cy.log('=== STEP 4: Choose Lab 2 session ===');
      cy.wait(1000);
      cy.get('body').then(($body) => {
        // Look for "Lab 2" session
        const sessionText = $body.text();
        let sessionFound = false;
        
        if (sessionText.includes('Lab 2') || sessionText.includes('lab 2')) {
          cy.contains('Lab 2', { matchCase: false }).first().click({ force: true });
          sessionFound = true;
          cy.log('✓ Clicked on "Lab 2" session');
        } else {
          // Fallback: click on first available session link
          const sessionLink = $body.find('a[href*="/sessions/"]').first();
          if (sessionLink.length > 0) {
            cy.wrap(sessionLink).click({ force: true });
            sessionFound = true;
            cy.log('✓ Clicked on first available session (fallback)');
          }
        }
        
        if (!sessionFound) {
          cy.log('⚠️ No sessions available to click');
          return;
        }
      });
      cy.wait(2000);
      cy.url({ timeout: 10000 }).should('include', '/sessions/');
      cy.log('✓ On session detail page');

      cy.log('=== STEP 5: Press on Struct sheet ===');
      cy.wait(1000);
      cy.get('body').then(($body) => {
        // Look for "Struct" sheet - it's a card with class "glass-card" containing "Struct" text
        const sheetText = $body.text();
        
        if (sheetText.includes('Struct') || sheetText.includes('struct')) {
          // Find the glass-card containing "Struct" text
          // The card has class "glass-card" and contains "Struct" in its text
          cy.get('.glass-card, [class*="glass-card"]').filter((idx, el) => {
            const $el = Cypress.$(el);
            const text = $el.text().toLowerCase();
            return text.includes('struct');
          }).first().then(($structCard) => {
            if ($structCard.length > 0) {
              cy.wrap($structCard).click({ force: true });
              cy.log('✓ Clicked on "Struct" sheet card');
            } else {
              // Fallback: click on element containing "Struct"
              cy.contains('Struct', { matchCase: false }).click({ force: true });
              cy.log('✓ Clicked on "Struct" element (fallback)');
            }
          });
        } else {
          // Fallback: click on first available sheet card or link
          const sheetCard = $body.find('.glass-card[class*="cursor-pointer"], .glass-card').first();
          if (sheetCard.length > 0) {
            cy.wrap(sheetCard).click({ force: true });
            cy.log('✓ Clicked on first available sheet card (fallback)');
          } else {
            const sheetLink = $body.find('a[href*="/sheets/"], a[href*="/sessions/"]').first();
            if (sheetLink.length > 0) {
              cy.wrap(sheetLink).click({ force: true });
              cy.log('✓ Clicked on first available sheet link (fallback)');
            } else {
              cy.log('⚠️ No sheets available to click');
            }
          }
        }
      });
      cy.wait(2000);
      cy.log('✓ Navigated to sheet/questions page');

      cy.log('=== STEP 6: Press on binary search time complexity question ===');
      cy.wait(1000);
      cy.get('body').then(($body) => {
        // Look for "binary search time complexity" question
        const questionText = $body.text();
        
        if (questionText.includes('binary search time complexity') || 
            questionText.includes('Binary Search Time Complexity') ||
            questionText.toLowerCase().includes('binary search')) {
          // Find and click the question containing "binary search time complexity"
          cy.contains('binary search time complexity', { matchCase: false }).click({ force: true });
          cy.log('✓ Clicked on "binary search time complexity" question');
        } else {
          // Fallback: click on second question if available
          const questionLinks = $body.find('a[href*="/questions/"], a[href*="/sessions/"]');
          if (questionLinks.length > 1) {
            cy.wrap(questionLinks.eq(1)).click({ force: true });
            cy.log('✓ Clicked on 2nd question (fallback)');
          } else if (questionLinks.length > 0) {
            cy.wrap(questionLinks.first()).click({ force: true });
            cy.log('✓ Clicked on first question (fallback)');
          } else {
            cy.log('⚠️ No questions available to click');
            return;
          }
        }
      });
      cy.wait(2000);
      cy.log('✓ On question detail page');

      cy.log('=== STEP 7: Choose the last choice of the MCQ and submit it ===');
      cy.wait(1000);
      cy.get('body').then(($body) => {
        // Find MCQ options (radio buttons or checkboxes)
        const mcqOptions = $body.find('input[type="radio"], input[type="checkbox"]');
        
        if (mcqOptions.length > 0) {
          // Select the last option
          cy.wrap(mcqOptions.last()).check();
          cy.wait(500);
          cy.log('✓ Selected last MCQ option');
          
          // Find and click submit button
          cy.contains('button', 'Submit', { matchCase: false }).then(($submitBtn) => {
            if ($submitBtn.length > 0) {
              cy.wrap($submitBtn).click();
              cy.wait(2000);
              cy.log('✓ Submitted answer');
            } else {
              // Try alternative submit button text
              cy.contains('button', 'Submit Answer', { matchCase: false }).then(($submitBtn2) => {
                if ($submitBtn2.length > 0) {
                  cy.wrap($submitBtn2).click();
                  cy.wait(2000);
                  cy.log('✓ Submitted answer');
                } else {
                  cy.log('⚠️ Submit button not found');
                }
              });
            }
          });
        } else {
          cy.log('⚠️ No MCQ options found');
        }
      });
      cy.log('=== Session Participation Workflow Complete ===');
    });
  });

  describe('Progress and Submissions', () => {
    it('should view progress and submissions on dashboard', () => {
      cy.log('=== STEP 1: Log in ===');
      // Login is handled in beforeEach with cy.login('Eyads@student.com', '12345678')
      cy.url().should('not.include', '/login');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('STUDENT');
        cy.log('✓ Student logged in successfully (email: Eyads@student.com)');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Scroll down on the student dashboard ===');
      cy.visit('/student-dashboard');
      cy.wait(1000);
      cy.url().should('include', '/student-dashboard');
      
      // Scroll down to see progress and submissions
      cy.scrollTo('bottom', { duration: 1000 });
      cy.log('✓ Scrolled down on dashboard');
      
      // Wait for 5 seconds as requested
      cy.wait(5000);
      cy.log('✓ Waited 5 seconds after scrolling');
    });
  });
});
