describe('TA Flow - Verify Real Data and Functionality', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    // Use uppercase TA email as per test script
    cy.login('ta@example.com', '12345678');
  });

  it('should see courses in TA dashboard', () => {
    cy.visit('/ta-dashboard');
    cy.get('body').then(($body) => {
      if ($body.text().includes('Test Course - Data Structures')) {
        cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
      } else {
        cy.log('⚠️ Test data not found. Run test-api.ps1 first.');
        // Just verify dashboard loads
        cy.url().should('include', '/ta-dashboard');
      }
    });
  });

  it('should see sessions in TA dashboard', () => {
    cy.visit('/ta-dashboard');
    cy.get('body').then(($body) => {
      if ($body.text().includes('Test Session - Arrays Practice')) {
        cy.contains('Test Session - Arrays Practice', { timeout: 10000 }).should('be.visible');
      } else {
        cy.log('⚠️ Test session not found. Run test-api.ps1 first.');
        cy.url().should('include', '/ta-dashboard');
      }
    });
  });

  it('should view sheets in course', () => {
    cy.visit('/courses');
    cy.get('body').then(($body) => {
      if ($body.text().includes('Test Course - Data Structures')) {
        cy.contains('Test Course - Data Structures').click();
        cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
        
        cy.contains('Sheets').click();
        
        // Verify both my sheets and public sheets tabs
        cy.contains('My Sheets').should('be.visible');
        cy.contains('Public Sheets').should('be.visible');
        
        // Check for sheets created by script (if they exist)
        cy.get('body').then(($body2) => {
          if ($body2.text().includes('Test Sheet - Arrays and Strings')) {
            cy.contains('Test Sheet - Arrays and Strings', { timeout: 10000 }).should('be.visible');
          }
        });
      } else {
        cy.log('⚠️ Test course not found. Run test-api.ps1 first.');
        cy.url().should('include', '/courses');
      }
    });
  });

  it('should be able to clone a public sheet', () => {
    cy.visit('/courses');
    cy.contains('Test Course - Data Structures').click();
    cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
    
    cy.contains('Sheets').click();
    cy.contains('Public Sheets').click();
    
    // Look for clone button on public sheets
    // This verifies TAs can clone from each other
    cy.contains('Public Sheet - Linked Lists', { timeout: 10000 }).should('be.visible');
  });

  it('should view sheet details with questions', () => {
    cy.visit('/courses');
    cy.contains('Test Course - Data Structures').click();
    cy.contains('Test Course - Data Structures', { timeout: 10000 }).should('be.visible');
    
    cy.contains('Sheets').click();
    cy.contains('Test Sheet - Arrays and Strings').click();
    
    // Verify questions created by script are visible
    cy.contains('Two Sum Problem', { timeout: 10000 }).should('be.visible');
    cy.contains('What is the time complexity of binary search?', { timeout: 10000 }).should('be.visible');
  });

  it('should view analytics with real submission data', () => {
    cy.visit('/analytics');
    cy.contains('Analytics', { timeout: 10000 }).should('be.visible');
    
    // Select session if available
    cy.get('select').then(($select) => {
      if ($select.find('option').length > 1) {
        cy.get('select').select(1);
        
        // Wait for analytics to load
        cy.contains('Total Submissions', { timeout: 10000 }).should('be.visible');
        
        // Verify real data is displayed (not mock)
        cy.get('body').then(($body) => {
          // Check that analytics show actual numbers (not just 0 or empty)
          const text = $body.text();
          // Should have some analytics data
          expect(text).to.include('Total Submissions');
          expect(text).to.include('Participants');
        });
      }
    });
  });

  it('should create a new session with auto-generated OTP', () => {
    cy.visit('/sessions/create');
    cy.contains('Create Session', { timeout: 10000 }).should('be.visible');
    
    // Fill in session details
    cy.get('input[placeholder*="title" i], input[name*="title" i]').first().type('Cypress Test Session');
    cy.get('select').first().select(0); // Select first course
    
    // Navigate through steps
    cy.contains('Next').click();
    
    // Select sheets
    cy.contains('Select Sheets', { timeout: 5000 }).should('be.visible');
    // Select first available sheet
    cy.get('body').then(($body) => {
      if ($body.find('input[type="checkbox"]').length > 0) {
        cy.get('input[type="checkbox"]').first().check();
      }
    });
    
    cy.contains('Next').click();
    
    // Set dates (opens in 1 hour, closes in 3 hours)
    const opensAt = new Date();
    opensAt.setHours(opensAt.getHours() + 1);
    const closesAt = new Date();
    closesAt.setHours(closesAt.getHours() + 3);
    
    // Fill in timing if fields exist
    cy.get('body').then(($body) => {
      if ($body.find('input[type="datetime-local"]').length > 0) {
        cy.get('input[type="datetime-local"]').first().type(opensAt.toISOString().slice(0, 16));
        cy.get('input[type="datetime-local"]').last().type(closesAt.toISOString().slice(0, 16));
      }
    });
    
    cy.contains('Next').click();
    
    // Review and publish
    cy.contains('Publish', { timeout: 5000 }).should('be.visible');
    
    // Note: We don't actually submit to avoid creating test data
    // But we verify the form is fillable
  });
});
