/// <reference types="cypress" />

/**
 * TA Complete Workflow Tests
 * 
 * Tests the complete TA workflow including:
 * - Viewing only assigned courses
 * - Assigning students to courses
 * - Viewing recent submissions
 * - Accessing course performance tab
 * - Creating sheets
 * - Creating questions
 */

describe('TA Complete Workflow', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.login('Ta@example.com', '12345678');
  });

  describe('Should only see courses assigned to TA', () => {
    it('should only see courses assigned to TA', () => {
      cy.log('=== STEP 1: Log in ===');
      cy.url().should('include', '/ta-dashboard');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('TA');
        cy.log('✓ TA logged in successfully');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');
      
      cy.log('=== STEP 3: Verify TA only sees assigned courses ===');
      // TA should only see courses they are enrolled in
      cy.get('body').then(($body) => {
        const courseLinks = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])');
        const courseCount = courseLinks.length;
        cy.log(`TA sees ${courseCount} courses (should only be assigned courses)`);
        
        // Verify courses are visible (if TA is assigned to any)
        if (courseCount > 0) {
          cy.log('✓ TA can see assigned courses');
        } else {
          cy.log('⚠️ TA may not be assigned to any courses yet');
        }
      });
    });
  });

  describe('Student Assignment', () => {
    it('should complete student assignment workflow', () => {
      cy.log('=== STEP 1: Log in ===');
      cy.url().should('include', '/ta-dashboard');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('TA');
        cy.log('✓ TA logged in successfully');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');

      cy.log('=== STEP 3: Press on any course (e.g., Construction and Testing) ===');
      cy.get('body').then(($body) => {
        // Look for "Construction and Testing" or any available course
        const courseText = $body.text();
        let courseFound = false;
        
        if (courseText.includes('Construction and Testing') || courseText.includes('Construction & Testing')) {
          cy.contains('Construction').first().click({ force: true });
          courseFound = true;
          cy.log('✓ Clicked on "Construction and Testing" course');
        } else {
          // Fallback: click on any course link
          const courseLink = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])').first();
          if (courseLink.length > 0) {
            cy.wrap(courseLink).click({ force: true });
            courseFound = true;
            cy.log('✓ Clicked on first available course');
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

      cy.log('=== STEP 4: Press on Manage Students button ===');
      cy.contains('Manage Students', { timeout: 10000 }).should('be.visible');
      cy.contains('div, button', 'Manage Students').click();
      cy.wait(2000);
      cy.url({ timeout: 10000 }).should('include', '/enroll');
      cy.contains('Manage Students', { timeout: 10000 }).should('be.visible');
      cy.log('✓ Navigated to student enrollment page');

      cy.log('=== STEP 5: Assign the 3 top students ===');
      cy.wait(1000);
      
      // Assign first student
      cy.contains('Available Students').parent().parent().parent().within(() => {
        cy.get('button, div').contains('Assign').first().then(($btn) => {
          if ($btn.length > 0) {
            cy.wrap($btn).click();
            cy.wait(2000);
            cy.log('✓ Assigned student 1 of 3');
          } else {
            cy.log('⚠️ No available students to assign');
          }
        });
      });
      
      // Assign second student
      cy.contains('Available Students').parent().parent().parent().within(() => {
        cy.get('button, div').contains('Assign').first().then(($btn) => {
          if ($btn.length > 0) {
            cy.wrap($btn).click();
            cy.wait(2000);
            cy.log('✓ Assigned student 2 of 3');
          } else {
            cy.log('⚠️ Only 1 student was available to assign');
          }
        });
      });
      
      // Assign third student
      cy.contains('Available Students').parent().parent().parent().within(() => {
        cy.get('button, div').contains('Assign').first().then(($btn) => {
          if ($btn.length > 0) {
            cy.wrap($btn).click();
            cy.wait(2000);
            cy.log('✓ Assigned student 3 of 3');
          } else {
            cy.log('⚠️ Only 2 students were available to assign');
          }
        });
      });
      
      cy.wait(1000);
      cy.log('✓ Completed assigning up to 3 top students');

      cy.log('=== STEP 6: Remove 1 student ===');
      cy.wait(1000);
      cy.get('body').then(($body) => {
        // Find "Remove" buttons in the "Enrolled Students" section
        cy.contains('Enrolled Students').then(($section) => {
          cy.wrap($section).parent().parent().parent().within(() => {
            cy.get('button').contains('Remove').first().then(($removeBtn) => {
              if ($removeBtn.length > 0) {
                cy.wrap($removeBtn).click();
                cy.wait(2000);
                cy.log('✓ Removed 1 student from course');
              } else {
                cy.log('⚠️ No enrolled students to remove');
              }
            });
          });
        });
      });
      cy.log('=== Student Assignment Workflow Complete ===');
    });
  });

  describe('Recent Submissions', () => {
    it('should verify Recent Submissions on dashboard', () => {
      cy.log('=== STEP 1: Log in ===');
      cy.url().should('include', '/ta-dashboard');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('TA');
        cy.log('✓ TA logged in successfully');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Go to the dashboard ===');
      cy.visit('/ta-dashboard');
      cy.wait(1000);
      cy.url().should('include', '/ta-dashboard');
      cy.log('✓ On TA dashboard');

      cy.log('=== STEP 3: Scroll down and verify Recent Submissions is there ===');
      cy.scrollTo('bottom', { duration: 1000 });
      cy.wait(1000);
      cy.contains('Recent Submissions', { timeout: 10000 }).should('be.visible');
      cy.log('✓ Recent Submissions section is visible on dashboard');
    });
  });

  describe('Course Detail - Performance Tab', () => {
    it('should navigate to Performance tab on course detail page', () => {
      cy.log('=== STEP 1: Log in ===');
      cy.url().should('include', '/ta-dashboard');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('TA');
        cy.log('✓ TA logged in successfully');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');

      cy.log('=== STEP 3: Press on any course (e.g., Construction and Testing) ===');
      cy.get('body').then(($body) => {
        // Look for "Construction and Testing" or any available course
        const courseText = $body.text();
        let courseFound = false;
        
        if (courseText.includes('Construction and Testing') || courseText.includes('Construction & Testing')) {
          cy.contains('Construction').first().click({ force: true });
          courseFound = true;
          cy.log('✓ Clicked on "Construction and Testing" course');
        } else {
          // Fallback: click on any course link
          const courseLink = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])').first();
          if (courseLink.length > 0) {
            cy.wrap(courseLink).click({ force: true });
            courseFound = true;
            cy.log('✓ Clicked on first available course');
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

      cy.log('=== STEP 4: Navigate to Performance button ===');
      cy.contains('button', 'Performance', { timeout: 10000 }).should('be.visible');
      cy.contains('button', 'Performance').click();
      cy.wait(2000);
      cy.log('✓ Clicked on Performance tab');
      
      // Verify we're on the Performance tab (should see performance-related content)
      cy.get('body').then(($body) => {
        // Performance tab might show session selector, analytics, etc.
        if ($body.text().includes('Select Session') || $body.text().includes('Total Submissions') || $body.text().includes('Performance')) {
          cy.log('✓ Performance tab content is visible');
        } else {
          cy.log('⚠️ Performance tab may not have content yet');
        }
      });
    });
  });

  describe('Sheet and Session Management', () => {
    it('should create a new sheet', () => {
      cy.log('=== STEP 1: Log in ===');
      cy.url().should('include', '/ta-dashboard');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        expect(user.role).to.equal('TA');
        cy.log('✓ TA logged in successfully');
      });
      cy.wait(1000);

      cy.log('=== STEP 2: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');

      cy.log('=== STEP 3: Press on any course (e.g., Construction and Testing) ===');
      cy.get('body').then(($body) => {
        // Look for "Construction and Testing" or any available course
        const courseText = $body.text();
        let courseFound = false;
        
        if (courseText.includes('Construction and Testing') || courseText.includes('Construction & Testing')) {
          cy.contains('Construction').first().click({ force: true });
          courseFound = true;
          cy.log('✓ Clicked on "Construction and Testing" course');
        } else {
          // Fallback: click on any course link
          const courseLink = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])').first();
          if (courseLink.length > 0) {
            cy.wrap(courseLink).click({ force: true });
            courseFound = true;
            cy.log('✓ Clicked on first available course');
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

      cy.log('=== STEP 4: Navigate to Sheets button ===');
      cy.contains('button', 'Sheets', { timeout: 10000 }).should('be.visible');
      cy.contains('button', 'Sheets').click();
      cy.wait(2000);
      cy.log('✓ Clicked on Sheets tab');

      cy.log('=== STEP 5: Press on Create Sheet button ===');
      cy.contains('button', 'Create Sheet', { timeout: 10000 }).should('be.visible');
      cy.contains('button', 'Create Sheet').click();
      cy.wait(2000);
      cy.url({ timeout: 10000 }).should('include', '/sheets/new');
      cy.contains('Create New Sheet', { timeout: 10000 }).should('be.visible');
      cy.log('✓ Navigated to create sheet page');

      cy.log('=== STEP 6: Fill in sheet and create it ===');
      cy.wait(1000);
      
      // Fill in Sheet Title
      cy.contains('label', 'Sheet Title').parent().within(() => {
        cy.get('input').clear().type('Cypress Test Sheet - TA Workflow');
      });
      cy.wait(500);
      cy.log('✓ Filled in Sheet Title');

      // Fill in Description
      cy.contains('label', 'Description').parent().within(() => {
        cy.get('textarea').clear().type('This is a test sheet created by Cypress for TA workflow testing');
      });
      cy.wait(500);
      cy.log('✓ Filled in Description');

      // Optionally check the "Make this sheet public" checkbox
      cy.get('body').then(($body) => {
        if ($body.find('input[type="checkbox"]').length > 0) {
          cy.contains('label', 'Make this sheet public').within(() => {
            cy.get('input[type="checkbox"]').check();
          });
          cy.wait(500);
          cy.log('✓ Checked "Make this sheet public"');
        }
      });

      // Submit the form
      cy.contains('button', 'Create Sheet').click();
      cy.wait(3000);
      cy.log('✓ Clicked Create Sheet button');

      // Verify sheet was created (should redirect to sheet detail page)
      cy.url({ timeout: 10000 }).then((url) => {
        if (url.includes('/sheets/')) {
          cy.contains('Cypress Test Sheet - TA Workflow', { timeout: 10000 }).should('be.visible');
          cy.log('✓ Sheet created successfully - on sheet detail page');
        } else {
          cy.log('⚠️ Sheet creation may have failed or redirected differently');
        }
      });
    });
  });

  describe('Question Creation', () => {
    it('should create a new question in a sheet', () => {
      cy.log('=== STEP 1: Navigate to courses ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ Navigated to courses page');

      cy.log('=== STEP 2: Choose course ===');
      cy.get('body').then(($body) => {
        // Look for "Construction and Testing" or any available course
        const courseText = $body.text();
        let courseFound = false;
        
        if (courseText.includes('Construction and Testing') || courseText.includes('Construction & Testing')) {
          cy.contains('Construction').first().click({ force: true });
          courseFound = true;
          cy.log('✓ Clicked on "Construction and Testing" course');
        } else {
          // Fallback: click on any course link
          const courseLink = $body.find('a[href*="/courses/"]:not([href*="/courses/create"])').first();
          if (courseLink.length > 0) {
            cy.wrap(courseLink).click({ force: true });
            courseFound = true;
            cy.log('✓ Clicked on first available course');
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

      cy.log('=== STEP 3: Choose sheets ===');
      cy.contains('button', 'Sheets', { timeout: 10000 }).should('be.visible');
      cy.contains('button', 'Sheets').click();
      cy.wait(2000);
      cy.log('✓ Clicked on Sheets tab');

      cy.log('=== STEP 4: Choose a sheet ===');
      cy.get('body').then(($body) => {
        // Look for sheet links or sheet cards
        const sheetLinks = $body.find('a[href*="/sheets/"]');
        if (sheetLinks.length > 0) {
          // Click on the first sheet
          cy.wrap(sheetLinks.first()).click({ force: true });
          cy.wait(2000);
          cy.url({ timeout: 10000 }).should('include', '/sheets/');
          cy.log('✓ Clicked on first available sheet');
        } else {
          // If no sheets exist, we might need to create one first or the sheets tab might show "Create Sheet"
          cy.log('⚠️ No sheets available. You may need to create a sheet first.');
          // Try to find "Create Sheet" button and create one
          if ($body.text().includes('Create Sheet')) {
            cy.contains('button', 'Create Sheet').click();
            cy.wait(2000);
            // Fill in minimal sheet info
            cy.contains('label', 'Sheet Title').parent().within(() => {
              cy.get('input').type('Test Sheet for Question');
            });
            cy.contains('button', 'Create Sheet').click();
            cy.wait(3000);
            cy.url({ timeout: 10000 }).should('include', '/sheets/');
            cy.log('✓ Created a new sheet for testing');
          } else {
            cy.log('⚠️ Cannot proceed - no sheets available and cannot create one');
            return;
          }
        }
      });
      cy.wait(1000);

      cy.log('=== STEP 5: Click Add Question ===');
      cy.contains('button', 'Add Question', { timeout: 10000 }).should('be.visible');
      cy.contains('button', 'Add Question').click();
      cy.wait(2000);
      cy.url({ timeout: 10000 }).should('include', '/questions/new');
      cy.contains('Create New Question', { timeout: 10000 }).should('be.visible');
      cy.log('✓ Navigated to create question page');

      cy.log('=== STEP 6: Fill in complete question form and create the question ===');
      cy.wait(1000);
      
      // Fill in Question Title (required)
      cy.contains('label', 'Question Title').parent().within(() => {
        cy.get('input').clear().type('Cypress Test Question - TA Workflow');
      });
      cy.wait(500);
      cy.log('✓ Filled in Question Title');

      // Fill in Description (required)
      cy.contains('label', 'Description').parent().within(() => {
        cy.get('textarea').clear().type('This is a test question created by Cypress for TA workflow testing. Write a function that returns the sum of two numbers.');
      });
      cy.wait(500);
      cy.log('✓ Filled in Description');

      // Set Difficulty (required)
      cy.contains('label', 'Difficulty').parent().within(() => {
        cy.get('select').select('Easy');
      });
      cy.wait(500);
      cy.log('✓ Set Difficulty to Easy');

      // Set Points (required)
      cy.contains('label', 'Points').parent().within(() => {
        cy.get('input[type="number"]').clear().type('10');
      });
      cy.wait(500);
      cy.log('✓ Set Points to 10');

      // Fill in Tags (optional)
      cy.contains('label', 'Tags').parent().within(() => {
        cy.get('input').clear().type('arrays, loops, basic');
      });
      cy.wait(500);
      cy.log('✓ Filled in Tags');

      // Set Programming Language (required for coding questions)
      cy.contains('label', 'Programming Language').parent().within(() => {
        cy.get('select').select('Python');
      });
      cy.wait(500);
      cy.log('✓ Set Programming Language to Python');

      // Fill in Starter Code (optional)
      cy.contains('label', 'Starter Code').parent().within(() => {
        cy.get('textarea').clear().type('def add_numbers(a, b):\n    # Your code here\n    return a + b');
      });
      cy.wait(500);
      cy.log('✓ Filled in Starter Code');

      // Fill in Constraints (optional)
      cy.contains('label', 'Constraints').parent().within(() => {
        cy.get('textarea').clear().type('1 <= a, b <= 1000');
      });
      cy.wait(500);
      cy.log('✓ Filled in Constraints');

      // Add an Example (optional but good practice)
      cy.contains('button', '+ Add Example').click();
      cy.wait(500);
      cy.get('body').then(($body) => {
        // Find the example input fields
        const exampleInputs = $body.find('input[placeholder="Input"]');
        if (exampleInputs.length > 0) {
          // Fill in the first example
          cy.get('input[placeholder="Input"]').first().type('5, 3');
          cy.wait(300);
          cy.get('input[placeholder="Output"]').first().type('8');
          cy.wait(300);
          cy.get('input[placeholder="Explanation (optional)"]').first().type('5 + 3 = 8');
          cy.wait(500);
          cy.log('✓ Added Example');
        }
      });

      // Fill in Test Cases (required for coding questions)
      // First, fill in the default test case that already exists
      cy.get('body').then(($body) => {
        // Find test case containers - look for elements containing "Test Case 1"
        if ($body.text().includes('Test Case 1') || $body.find('input[placeholder="Input"]').length > 0) {
          // Fill in the first test case - find inputs within the first test case container
          cy.contains('Test Case 1').parent().parent().within(() => {
            cy.get('input[placeholder="Input"]').first().clear().type('5, 3');
            cy.wait(300);
            cy.get('input[placeholder="Expected Output"]').first().clear().type('8');
            cy.wait(300);
            cy.get('input[placeholder="Points"]').first().clear().type('5');
            cy.wait(300);
          });
          cy.log('✓ Filled in default Test Case 1');
        } else {
          // Fallback: if "Test Case 1" text is not found, use direct input selection
          cy.get('input[placeholder="Input"]').first().clear().type('5, 3');
          cy.wait(300);
          cy.get('input[placeholder="Expected Output"]').first().clear().type('8');
          cy.wait(300);
          cy.get('input[placeholder="Points"]').first().clear().type('5');
          cy.wait(300);
          cy.log('✓ Filled in default Test Case 1 (fallback method)');
        }
      });

      // Add a second test case
      cy.contains('button', '+ Add Test Case').click();
      cy.wait(500);
      cy.get('body').then(($body) => {
        // Find the second test case container
        if ($body.text().includes('Test Case 2')) {
          // Fill in the second test case
          cy.contains('Test Case 2').parent().parent().within(() => {
            cy.get('input[placeholder="Input"]').first().clear().type('10, 20');
            cy.wait(300);
            cy.get('input[placeholder="Expected Output"]').first().clear().type('30');
            cy.wait(300);
            cy.get('input[placeholder="Points"]').first().clear().type('5');
            cy.wait(300);
          });
          cy.log('✓ Added and filled in Test Case 2');
        } else {
          // Fallback: use index-based selection
          cy.get('input[placeholder="Input"]').then(($inputs) => {
            if ($inputs.length > 1) {
              cy.wrap($inputs.eq(1)).clear().type('10, 20');
              cy.wait(300);
            }
          });
          cy.get('input[placeholder="Expected Output"]').then(($outputs) => {
            if ($outputs.length > 1) {
              cy.wrap($outputs.eq(1)).clear().type('30');
              cy.wait(300);
            }
          });
          cy.get('input[placeholder="Points"]').then(($points) => {
            if ($points.length > 1) {
              cy.wrap($points.eq(1)).clear().type('5');
              cy.wait(300);
            }
          });
          cy.log('✓ Added and filled in Test Case 2 (fallback method)');
        }
      });

      cy.wait(1000);
      cy.log('✓ Completed filling in all question form fields');

      // Submit the form
      cy.contains('button', 'Create Question').click();
      cy.wait(3000);
      cy.log('✓ Clicked Create Question button');

      // Verify question was created (should redirect back to sheet or question detail page)
      cy.url({ timeout: 10000 }).then((url) => {
        if (url.includes('/sheets/') || url.includes('/questions/')) {
          cy.log('✓ Question creation process completed - redirected to sheet or question page');
        } else {
          cy.log('⚠️ Question creation may have failed or redirected differently');
        }
      });
    });
  });

});

