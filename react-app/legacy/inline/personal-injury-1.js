
        document.querySelectorAll('.law-sidebar .list-group-item[href^="#"]').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const targetId = this.getAttribute('href').substring(1);
                const targetAccordion = document.getElementById(targetId);
                
                if (targetAccordion) {
                    // Close all accordions first
                    document.querySelectorAll('.accordion-collapse').forEach(collapse => {
                        bootstrap.Collapse.getOrCreateInstance(collapse).hide();
                    });
                    
                    // Open target accordion
                    const collapseElement = targetAccordion.querySelector('.accordion-collapse');
                    if (collapseElement) {
                        bootstrap.Collapse.getOrCreateInstance(collapseElement).show();
                    }
                    
                    // Scroll to top of page
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
        });
    