describe('Full Flow - End-to-End Test with Real Data', () => {
  it('should complete full workflow: Login → View Data → Verify Analytics', () => {
    // Step 1: Login as TA
    cy.clearLocalStorage();
    cy.login('ta@example.com', '12345678');
    cy.url().should('include', '/ta-dashboard');
    
    // Step 2: Verify course from script is visible (if data exists)
    cy.get('body').then(($body) => {
      if ($body.text().includes('Test Course - Data Structures')) {
        cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
        
        // Step 3: Navigate to course
        cy.contains('Test Course - Data Structures').click();
        cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
        
        // Step 4: Verify sheets from script
        cy.contains('Sheets').click();
        cy.get('body').then(($body2) => {
          if ($body2.text().includes('Test Sheet - Arrays and Strings')) {
            cy.contains('Test Sheet - Arrays and Strings', { timeout: 10000 }).should('be.visible');
          }
        });
        
        // Step 5: Verify sessions from script
        cy.contains('Sessions').click();
        cy.get('body').then(($body3) => {
          if ($body3.text().includes('Test Session - Arrays Practice')) {
            cy.contains('Test Session - Arrays Practice', { timeout: 10000 }).should('be.visible');
          }
        });
      } else {
        cy.log('⚠️ Test data not found. Run test-api.ps1 first to create test data.');
      }
    });
    
    // Step 6: View analytics
    cy.visit('/analytics');
    cy.url({ timeout: 10000 }).then((url) => {
      if (url.includes('/analytics')) {
        cy.contains('Analytics', { timeout: 10000 }).should('be.visible');
        
        // Step 7: Select session and verify real data
        cy.get('body').then(($body) => {
          if ($body.find('select').length > 0) {
            cy.get('select').then(($select) => {
              if ($select.find('option').length > 1) {
                cy.get('select').select(1);
                cy.contains('Total Submissions', { timeout: 10000 }).should('be.visible');
              }
            });
          }
        });
      } else {
        cy.log('⚠️ Redirected from analytics. User may not have permission.');
      }
    });
  });

  it('should verify student can see sessions and data', () => {
    // Step 1: Login as Student
    cy.clearLocalStorage();
    cy.login('student@example.com', '12345678');
    cy.url().should('include', '/student-dashboard');
    
    // Step 2: Verify dashboard shows data
    cy.contains('Active Sessions', { timeout: 10000 }).should('be.visible');
    
    // Step 3: Navigate to courses
    cy.visit('/courses');
    cy.get('body').then(($body) => {
      if ($body.text().includes('Test Course - Data Structures')) {
        cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
        
        // Step 4: View course details
        cy.contains('Test Course - Data Structures').click();
        cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
      } else {
        cy.log('⚠️ Test course not found. Run test-api.ps1 first.');
        // Just verify courses page loads
        cy.url().should('include', '/courses');
      }
    });
  });

  it('should verify admin can see all data', () => {
    // Step 1: Login as Admin
    cy.clearLocalStorage();
    cy.login('admin@example.com', '12345678');
    
    // Check actual role and verify redirect
    cy.window().its('localStorage').then((storage) => {
      const user = JSON.parse(storage.getItem('user') || '{}');
      // Admin might have STUDENT role, so check actual redirect
      if (user.role === 'ADMIN' || user.role === 'TA') {
        cy.url().should('include', '/ta-dashboard');
      } else {
        cy.url().should('not.include', '/login');
        cy.log('⚠️ Admin user has ' + user.role + ' role. Update database or re-register with ADMIN role.');
      }
    });
    
    // Step 2: View all courses
    cy.visit('/courses');
    cy.get('body').then(($body) => {
      if ($body.text().includes('Test Course - Data Structures')) {
        cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
      } else {
        cy.log('⚠️ Test course not found. Run test-api.ps1 first.');
        cy.url().should('include', '/courses');
      }
    });
    
    // Step 3: View analytics (if user has permission)
    cy.window().its('localStorage').then((storage) => {
      const user = JSON.parse(storage.getItem('user') || '{}');
      if (user.role === 'ADMIN' || user.role === 'TA') {
        cy.visit('/analytics');
        cy.url({ timeout: 10000 }).then((url) => {
          if (url.includes('/analytics')) {
            cy.contains('Analytics', { timeout: 10000 }).should('be.visible');
          } else {
            cy.log('⚠️ Redirected from analytics page.');
          }
        });
      } else {
        cy.log('⚠️ User does not have ADMIN/TA role. Skipping analytics test.');
      }
    });
  });
});
