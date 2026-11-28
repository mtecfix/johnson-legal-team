
        // Update navigation based on login state
        function updateNavigation() {
            const loginLink = document.getElementById('loginDashboardLink');
            if (sessionStorage.getItem('clientLoggedIn')) {
                loginLink.textContent = 'Dashboard';
                loginLink.href = 'client-dashboard.html';
            } else {
                loginLink.textContent = 'Login';
                loginLink.href = 'client-login.html';
            }
        }

        // Generate simple math captcha
        function generateCaptcha() {
            const num1 = Math.floor(Math.random() * 10) + 1;
            const num2 = Math.floor(Math.random() * 10) + 1;
            const answer = num1 + num2;
            document.getElementById('captchaQuestion').textContent = num1 + ' + ' + num2;
            document.getElementById('captchaCorrect').value = answer;
        }

        // Initialize captcha when page loads
        document.addEventListener('DOMContentLoaded', function() {
            updateNavigation();
            generateCaptcha();
            
            // Validate captcha on form submission
            document.querySelector('form').addEventListener('submit', function(e) {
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
    