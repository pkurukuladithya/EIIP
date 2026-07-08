const ctx = document.getElementById('vendorChart').getContext('2d');
let vendorChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
        labels: [],
        datasets: [{
            data: [],
            backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
            borderWidth: 0
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'right', labels: { color: '#94a3b8' } }
        }
    }
});

function updateChart(inventory) {
    // Count vendors
    const vendorCounts = {};
    inventory.forEach(dev => {
        vendorCounts[dev.vendor] = (vendorCounts[dev.vendor] || 0) + 1;
    });

    vendorChart.data.labels = Object.keys(vendorCounts);
    vendorChart.data.datasets[0].data = Object.values(vendorCounts);
    vendorChart.update();
}