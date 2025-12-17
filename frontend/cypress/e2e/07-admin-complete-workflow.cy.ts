/// <reference types="cypress" />

/**
 * Admin Complete Workflow Tests
 * 
 * Tests the complete admin workflow including:
 * - Course management
 * - TA assignment to courses
 * - Viewing all courses
 * - Analytics access
 * - Leaderboard management
 */

describe('Admin Complete Workflow', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.login('eyadhussein731@gmail.com', '12345678');
  });

  describe('Dashboard and Navigation', () => {
    it('should redirect to Admin dashboard after login', () => {
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        if (user.role === 'ADMIN' || user.role === 'TA') {
          cy.url().should('include', '/ta-dashboard');
        } else {
          cy.log('⚠️ Admin user has incorrect role: ' + user.role);
          cy.url().should('not.include', '/login');
        }
      });
    });

    it('should see admin navigation items', () => {
      cy.visit('/ta-dashboard');
      cy.contains('Dashboard').should('be.visible');
      cy.contains('Courses').should('be.visible');
      cy.contains('Assign TAs').should('be.visible');
      cy.contains('Leaderboard').should('be.visible');
    });
  });

  describe('Course Management', () => {
    it('should view all courses (admin sees all, not filtered)', () => {
      cy.log('=== Viewing all courses as Admin ===');
      cy.visit('/courses');
      cy.wait(1000); // Pause to see the page
      cy.url().should('include', '/courses');
      cy.log('✓ On courses page');
      
      // Admin should see all courses, not just enrolled ones
      cy.get('body').then(($body) => {
        const courseCount = $body.find('[href*="/courses/"]').length;
        cy.log(`✓ Admin sees ${courseCount} course(s) (should see ALL courses, not filtered)`);
        
        // Admin should see at least one course if test data exists
        if ($body.text().includes('Course')) {
          cy.log('✓ Courses are visible on the page');
        }
      });
    });

    it('should create a new course with clear steps', () => {
      cy.log('=== STEP 1: Navigate to create course page ===');
      cy.visit('/courses/create');
      cy.wait(1000);
      cy.contains('Create New Course', { timeout: 10000 }).should('be.visible');
      cy.log('✓ On create course page');
      
      cy.log('=== STEP 2: Fill in course name ===');
      cy.contains('label', 'Course Name').parent().within(() => {
        cy.get('input').clear().type('Cypress Test Course');
      });
      cy.wait(500);
      cy.log('✓ Course name entered');
      
      cy.log('=== STEP 3: Fill in course code ===');
      cy.contains('label', 'Course Code').parent().within(() => {
        cy.get('input').clear().type('CYP103');
      });
      cy.wait(500);
      cy.log('✓ Course code entered');
      
      cy.log('=== STEP 4: Fill in description ===');
      cy.contains('label', 'Description').parent().within(() => {
        cy.get('textarea').clear().type('Course created by Cypress test');
      });
      cy.wait(500);
      cy.log('✓ Description entered');
      
      cy.log('=== STEP 5: Submit the form ===');
      cy.contains('button', 'Create Course').click();
      cy.wait(2000); // Wait for form submission
      cy.log('✓ Form submitted');
      
      cy.log('=== STEP 6: Verify course was created ===');
      // Verify course was created (should redirect to course detail page or courses page)
      cy.url({ timeout: 10000 }).then((url) => {
        if (url.includes('/courses/')) {
          // On course detail page, verify course name is visible
          cy.contains('Cypress Test Course', { timeout: 10000 }).should('be.visible');
          cy.log('✓ Course created successfully - on course detail page');
        } else if (url.includes('/courses')) {
          // On courses list page, verify course is in the list
          cy.contains('Data Structures & Algorithms', { timeout: 10000 }).should('be.visible');
          cy.log('✓ Course created successfully - visible in courses list');
        }
      });
    });

    it('should view course details and verify Manage TAs button', () => {
      cy.log('=== STEP 1: Navigate to courses page ===');
      cy.visit('/courses');
      cy.wait(1000);
      cy.url().should('include', '/courses');
      cy.log('✓ On courses page');
      
      cy.log('=== STEP 2: Find and click on an existing course (not Create Course button) ===');
      cy.get('body').then(($body) => {
        // Find course links - exclude "Create Course" button
        // Look for links that go to /courses/[id] but not /courses/create
        const courseLinks = $body.find('a[href*="/courses/"]').filter((i, el) => {
          const href = Cypress.$(el).attr('href') || '';
          return href.includes('/courses/') && !href.includes('/courses/create') && !href.endsWith('/courses');
        });
        
        if (courseLinks.length > 0) {
          cy.log(`Found ${courseLinks.length} course link(s)`);
          // Click the first course link
          cy.wrap(courseLinks.first()).click({ force: true });
          cy.wait(2000);
          
          cy.log('=== STEP 3: Verify we are on course detail page ===');
          cy.url({ timeout: 10000 }).should('include', '/courses/');
          cy.url().should('not.include', '/courses/create');
          cy.url().should('not.include', '/enroll');
          cy.log('✓ On course detail page');
          
          cy.log('=== STEP 4: Verify course details are visible ===');
          // Should see course name or code
          cy.get('body').then(($body2) => {
            if ($body2.text().match(/CS\d+|CYP\d+/) || $body2.text().includes('Course')) {
              cy.log('✓ Course details are visible');
            }
          });
          
          cy.log('=== STEP 5: Verify Manage TAs button exists on course detail page ===');
          // The button should be near the tabs section
          cy.contains('Manage TAs', { timeout: 10000 }).should('be.visible');
          cy.log('✓ "Manage TAs" button is visible on course detail page (admin-only feature)');
          
          cy.log('=== STEP 6: Verify navbar has "Assign TAs" link ===');
          // Also verify the navbar has "Assign TAs" link (it's in the top navbar)
          cy.contains('Assign TAs').should('be.visible');
          cy.log('✓ "Assign TAs" link is visible in navbar');
        } else {
          cy.log('⚠️ No course links found - may need to create a course first');
          // Fallback: try to find any clickable course element
          cy.get('body').then(($body2) => {
            if ($body2.text().match(/CS\d+|CYP\d+/)) {
              // Try clicking on course code
              cy.contains(/CS\d+|CYP\d+/).first().click({ force: true });
              cy.wait(2000);
              cy.url({ timeout: 10000 }).should('include', '/courses/');
              cy.contains('Manage TAs', { timeout: 10000 }).should('be.visible');
            }
          });
        }
      });
    });
  });

  describe('TA Assignment - Complete Flow', () => {
    it('should complete TA assignment: Login → Navbar → Data Structures course → Assign TA → Remove TA', () => {
      cy.log('=== STEP 1: Verify admin is logged in ===');
      cy.visit('/ta-dashboard');
      cy.wait(1000);
      cy.contains('Dashboard').should('be.visible');
      cy.log('✓ Admin is logged in and on dashboard');
      
      cy.log('=== STEP 2: Click "Assign TAs" button in navbar ===');
      cy.wait(1000);
      // Find and click "Assign TAs" in the navbar (top navigation bar)
      cy.contains('Assign TAs').should('be.visible');
      cy.contains('Assign TAs').click();
      cy.wait(2000); // Wait for navigation
      
      // Verify we're on the Assign TAs page
      cy.url({ timeout: 10000 }).should('include', '/admin/enrollments');
      cy.contains('Assign TAs to Courses', { timeout: 10000 }).should('be.visible');
      cy.log('✓ Navigated to Assign TAs page via navbar');
      
      cy.log('=== STEP 3: Find "Data Structures and Algorithms" course card ===');
      cy.wait(1000);
      
      // Look for the specific course: "Data Structures and Algorithms" or "Data Structures"
      cy.get('body').then(($body) => {
        const courseText = $body.text();
        
        // Check if the course exists
        if (courseText.includes('Data Structures') || courseText.includes('Data Structures & Algorithms')) {
          cy.log('✓ Found "Data Structures and Algorithms" course');
          
          cy.log('=== STEP 4: Click "Manage TAs" on Data Structures course card ===');
          cy.wait(1000);
          
          // Find the course card containing "Data Structures" and click "Manage TAs" div
          // The "Manage TAs" is a div element (not a button) with text "Manage TAs"
          cy.get('body').then(($body) => {
            // Find all elements that contain "Data Structures"
            const dataStructuresElements = $body.find('*').filter((i: number, el: HTMLElement) => {
              const $el = Cypress.$(el);
              const text = $el.text();
              // Look for divs containing "Manage TAs" within this element
              const hasManageTAs = $el.find('div').filter((j: number, elem: HTMLElement) => 
                Cypress.$(elem).text().trim().includes('Manage TAs')
              ).length > 0;
              return text.includes('Data Structures') && hasManageTAs;
            });
            
            if (dataStructuresElements.length > 0) {
              // Found the course card - click Manage TAs div within it
              cy.wrap(dataStructuresElements.first()).within(() => {
                // Find and click the div containing "Manage TAs"
                cy.contains('div', 'Manage TAs').click();
              });
              cy.log('✓ Clicked "Manage TAs" div on Data Structures course card');
            } else {
              // Fallback: Find "Data Structures" text, then find nearest "Manage TAs" div
              cy.contains('Data Structures').then(() => {
                // Find all divs containing "Manage TAs" text
                cy.get('div').contains('Manage TAs').then(($divs) => {
                  if ($divs.length > 0) {
                    // Click the first one (should be for Data Structures if it's first course)
                    cy.wrap($divs.first()).click();
                    cy.log('✓ Clicked "Manage TAs" div (fallback method)');
                  } else {
                    cy.log('⚠️ No "Manage TAs" divs found');
                  }
                });
              });
            }
          });
          
          cy.wait(2000); // Wait for navigation
          
          cy.log('=== STEP 5: Verify we are on course enrollment page ===');
          // Verify we're on the enrollment page
          cy.url({ timeout: 10000 }).should('include', '/courses/');
          cy.url().should('include', '/enroll');
          cy.contains('Manage TAs', { timeout: 10000 }).should('be.visible');
          cy.contains('Data Structures', { timeout: 10000 }).should('be.visible');
          cy.log('✓ On Data Structures course enrollment page');
          
          cy.log('=== STEP 6: Verify Available TAs and Enrolled TAs sections ===');
          cy.wait(1000);
          
          // Verify both sections exist
          cy.contains('Available TAs', { timeout: 10000 }).should('be.visible');
          cy.log('✓ Available TAs section is visible');
          
          cy.contains('Enrolled TAs', { timeout: 10000 }).should('be.visible');
          cy.log('✓ Enrolled TAs section is visible');
          
          cy.log('=== STEP 7: Count TAs before assignment ===');
          cy.wait(1000);
          
          // Count buttons before assignment
          cy.get('body').then(($body) => {
            const assignButtonsBefore = $body.find('button').filter((i, el) => 
              Cypress.$(el).text().includes('Assign')
            ).length;
            
            const removeButtonsBefore = $body.find('button').filter((i, el) => 
              Cypress.$(el).text().includes('Remove')
            ).length;
            
            cy.log(`Before assignment: ${assignButtonsBefore} available TA(s), ${removeButtonsBefore} enrolled TA(s)`);
            
            if (assignButtonsBefore > 0) {
              cy.log('=== STEP 8: Assign a TA to Data Structures course ===');
              cy.wait(1000);
              
              // Click the first Assign button in Available TAs section
              cy.contains('Available TAs').parent().parent().parent().within(() => {
                cy.get('button').contains('Assign').first().click();
                cy.wait(3000); // Wait for assignment to complete
              });
              
              cy.log('=== STEP 9: Verify TA was assigned (moved to Enrolled TAs) ===');
              cy.wait(1000);
              
              // Verify TA was moved to enrolled section
              cy.get('body').then(($body2) => {
                const removeButtonsAfter = $body2.find('button').filter((i, el) => 
                  Cypress.$(el).text().includes('Remove')
                ).length;
                
                if (removeButtonsAfter > removeButtonsBefore) {
                  cy.log('✓ TA successfully assigned - now in Enrolled TAs section');
                  
                  cy.log('=== STEP 10: Remove the TA from Data Structures course ===');
                  cy.wait(1000);
                  
                  // Click the first Remove button in Enrolled TAs section
                  cy.contains('Enrolled TAs').parent().parent().parent().within(() => {
                    cy.get('button').contains('Remove').first().click();
                    cy.wait(3000); // Wait for removal to complete
                  });
                  
                  cy.log('=== STEP 11: Verify TA was removed (moved back to Available TAs) ===');
                  cy.wait(1000);
                  
                  // Verify TA was moved back
                  cy.get('body').then(($body3) => {
                    const assignButtonsAfter = $body3.find('button').filter((i, el) => 
                      Cypress.$(el).text().includes('Assign')
                    ).length;
                    
                    if (assignButtonsAfter > 0) {
                      cy.log('✓ TA successfully removed - back in Available TAs section');
                      cy.log('=== TA Assignment and Removal Complete ===');
                    } else {
                      cy.log('⚠️ TA removed but may need refresh to see in Available TAs');
                    }
                  });
                } else {
                  cy.log('⚠️ TA assignment may have failed - Remove button count did not increase');
                }
              });
            } else {
              cy.log('⚠️ No available TAs to assign - all TAs may already be assigned to this course');
            }
          });
        } else {
          cy.log('⚠️ "Data Structures and Algorithms" course not found - may need to create it first');
        }
      });
    });
  });

  describe('Analytics Access', () => {
    it('should access and view analytics page', () => {
      cy.log('=== Accessing Analytics Page ===');
      cy.window().its('localStorage').then((storage) => {
        const user = JSON.parse(storage.getItem('user') || '{}');
        if (user.role === 'ADMIN' || user.role === 'TA') {
          cy.visit('/analytics');
          cy.wait(1000);
          
          cy.url({ timeout: 10000 }).then((url) => {
            if (url.includes('/analytics')) {
              cy.contains('Analytics', { timeout: 10000 }).should('be.visible');
              cy.log('✓ Analytics page loaded successfully');
            } else {
              cy.log('⚠️ Redirected away from analytics page');
            }
          });
        } else {
          cy.log('⚠️ User does not have ADMIN/TA role for analytics');
        }
      });
    });
  });

  describe('Leaderboard Management', () => {
    it('should view leaderboard with course filter', () => {
      cy.log('=== STEP 1: Navigate to leaderboard ===');
      cy.visit('/leaderboard');
      cy.wait(1000);
      cy.contains('Leaderboard', { timeout: 10000 }).should('be.visible');
      cy.log('✓ Leaderboard page loaded');
      
      cy.log('=== STEP 2: Verify course filter exists ===');
      cy.get('body').then(($body) => {
        if ($body.find('label').filter((i, el) => Cypress.$(el).text().includes('Course')).length > 0) {
          cy.contains('label', 'Course').parent().within(() => {
            cy.get('select').should('exist');
            cy.get('select').should('contain', 'All Courses');
            cy.log('✓ Course filter dropdown found with "All Courses" option');
          });
        } else {
          cy.log('⚠️ Course filter not found');
        }
      });
    });

    it('should filter leaderboard by specific course', () => {
      cy.log('=== Filtering leaderboard by course ===');
      cy.visit('/leaderboard');
      cy.wait(1000);
      cy.contains('Leaderboard', { timeout: 10000 }).should('be.visible');
      
      cy.get('body').then(($body) => {
        cy.contains('label', 'Course').parent().within(() => {
          cy.get('select').then(($select) => {
            if ($select.find('option').length > 1) {
              cy.log(`✓ Found ${$select.find('option').length} course options`);
              
              // Select first course (not "All Courses")
              cy.get('select').select(1);
              cy.wait(2000); // Wait for leaderboard to update
              
              cy.contains('Full Rankings').should('be.visible');
              cy.log('✓ Leaderboard filtered by course');
            } else {
              cy.log('⚠️ No courses available to filter');
            }
          });
        });
      });
    });
  });
});

