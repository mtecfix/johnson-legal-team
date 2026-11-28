
        // Webhook Form Handler
        function handleFormSubmission(event) {
            event.preventDefault();
            const form = event.target;
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            
            // Add timestamp and user agent
            data.submitted_at = new Date().toISOString();
            data.user_agent = navigator.userAgent;
            data.page_url = window.location.href;
            
            console.log('Form Data Ready:', data);
            
            // Show success message for now
            alert('Thank you! We will contact you within 24 hours.');
            form.reset();
        }
        
        
        // Initialize
        window.addEventListener('load', () => {
            
            // Initialize captcha when page loads
            document.addEventListener('DOMContentLoaded', function() {
                // Update navigation based on login state
                updateNavigation();
                
                // Attach form handlers
                document.querySelectorAll('.webhook-form').forEach(form => {
                    form.addEventListener('submit', handleFormSubmission);
                });

                // Show contact form when button is clicked
                document.getElementById('showContactForm').addEventListener('click', function() {
                    document.getElementById('contactFormContainer').style.display = 'block';
                    this.style.display = 'none';
                    generateCaptcha();
                });

                // Generate simple math captcha
                function generateCaptcha() {
                    const num1 = Math.floor(Math.random() * 10) + 1;
                    const num2 = Math.floor(Math.random() * 10) + 1;
                    const answer = num1 + num2;
                    document.getElementById('captchaQuestion').textContent = num1 + ' + ' + num2;
                    document.getElementById('captchaCorrect').value = answer;
                }

                // Validate captcha on form submission
                document.getElementById('contactForm').addEventListener('submit', function(e) {
                    const userAnswer = parseInt(document.getElementById('captchaAnswer').value);
                    const correctAnswer = parseInt(document.getElementById('captchaCorrect').value);
                    
                    if (userAnswer !== correctAnswer) {
                        e.preventDefault();
                        alert('Please solve the math problem correctly.');
                        generateCaptcha();
                        document.getElementById('captchaAnswer').value = '';
                        return false;
                    }
                });
            });

            // Update navigation based on login state
            function updateNavigation() {
                const loginLink = document.getElementById('loginDashboardLink');
                const loginLinkFooter = document.getElementById('loginDashboardLinkFooter');
                
                if (sessionStorage.getItem('clientLoggedIn')) {
                    if (loginLink) {
                        loginLink.textContent = 'Dashboard';
                        loginLink.href = 'client-dashboard.html';
                    }
                    if (loginLinkFooter) {
                        loginLinkFooter.textContent = 'Dashboard';
                        loginLinkFooter.href = 'client-dashboard.html';
                    }
                } else {
                    if (loginLink) {
                        loginLink.textContent = 'Login';
                        loginLink.href = 'client-login.html';
                    }
                    if (loginLinkFooter) {
                        loginLinkFooter.textContent = 'Login';
                        loginLinkFooter.href = 'client-login.html';
                    }
                }
            }

            // Ensure social icons are present in footer
            function ensureSocialIcons() {
                const socialDiv = document.querySelector('footer .d-flex.justify-content-md-end:last-child');
                if (socialDiv && socialDiv.children.length === 0) {
                    socialDiv.innerHTML = `
                        <a href="https://www.linkedin.com/company/johnson-legal-team-birmingham" class="me-2" style="color: var(--accent-secondary) !important;"><i class="fab fa-linkedin-in"></i></a>
                        <a href="https://maps.google.com/?q=1221+Bowers+St,+Birmingham,+MI+48012" class="me-2" style="color: var(--accent-secondary) !important;"><i class="fab fa-google"></i></a>
                        <a href="https://www.facebook.com/JohnsonLegalTeamMI" class="me-2" style="color: var(--accent-secondary) !important;"><i class="fab fa-facebook-f"></i></a>
                        <a href="https://www.instagram.com/johnsonlegalteam" style="color: var(--accent-secondary) !important;"><i class="fab fa-instagram"></i></a>
                    `;
                }
            }

            // Call both functions
            updateNavigation();
            ensureSocialIcons();
        });
    