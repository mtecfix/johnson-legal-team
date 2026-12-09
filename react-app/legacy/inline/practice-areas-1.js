
        // Webhook Form Handler
        function handleFormSubmission(event) {
            event.preventDefault();
            const form = event.target;
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            
            // Add metadata
            data.submitted_at = new Date().toISOString();
            data.user_agent = navigator.userAgent;
            data.page_url = window.location.href;
            
            console.log('Form Data Ready:', data);
            
            // Show success message
            const practiceArea = data.practice_area.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
            alert(`Thank you! We'll contact you within 24 hours about your ${practiceArea} case.`);
            form.reset();
        }
        
        // Initialize form handlers
        window.addEventListener('load', () => {
            document.querySelectorAll('.webhook-form').forEach(form => {
                form.addEventListener('submit', handleFormSubmission);
            });
        });
    