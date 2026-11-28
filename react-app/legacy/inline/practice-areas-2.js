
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

        // Initialize navigation on page load
        document.addEventListener('DOMContentLoaded', updateNavigation);
    