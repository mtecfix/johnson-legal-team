
        // Update navigation immediately when script loads
        window.addEventListener('load', function() {
            const loginLink = document.getElementById('loginDashboardLink');
            if (sessionStorage.getItem('clientLoggedIn')) {
                loginLink.textContent = 'Dashboard';
                loginLink.href = 'client-dashboard.html';
            } else {
                loginLink.textContent = 'Login';
                loginLink.href = 'client-login.html';
            }
        });
    