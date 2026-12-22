    // ================= 1. DASHBOARD LOGIC =================
    function renderDashboard() {
      const activeCount = orders.filter(o => o.status === 'Pendiente' || o.status === 'En Proceso').length;
      const completedCount = orders.filter(o => o.status === 'Completado').length;

      document.getElementById('metric-active-jobs').innerText = activeCount;
      document.getElementById('metric-total-clients').innerText = clients.length;
      document.getElementById('metric-stock-total').innerText = inventory.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);
      const now = new Date();
      const monthSales = orders
        .filter(order => {
          const date = new Date(order.date);
          return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
        })
        .reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0);
      document.getElementById('metric-sales-month').innerText = `$ ${monthSales.toLocaleString('es-AR')}`;

      const totalOrders = orders.length;
      const normalizedType = order => String(order.type || '').toLocaleLowerCase();
      const workTypes = [
        { id: 'printing', matches: type => type.includes('impresión') || type.includes('impresion') || type.includes('sticker') },
        { id: 'sublimation', matches: type => type.includes('sublim') },
        { id: 'design', matches: type => type.includes('diseño') || type.includes('diseno') }
      ];

      workTypes.forEach(({ id, matches }) => {
        const count = orders.filter(order => matches(normalizedType(order))).length;
        const percentage = totalOrders ? Math.round((count / totalOrders) * 100) : 0;
        const percent = document.getElementById(`stat-${id}-percent`);
        const bar = document.getElementById(`stat-${id}-bar`);
        if (percent) percent.innerText = `${percentage}%`;
        if (bar) bar.style.width = `${percentage}%`;
      });

      // Sales chart
      const line = document.getElementById('dashboard-sales-line');
      const area = document.getElementById('dashboard-sales-area');
      if (line && area) {
        const buckets = Array.from({ length: 12 }, (_, index) => 0);
        orders.forEach(order => {
          const date = new Date(order.date);
          if (!Number.isNaN(date.getTime())) buckets[Math.min(11, Math.floor((date.getDate() - 1) / 3))] += Number(order.totalAmount) || 0;
        });
        if (!orders.length) buckets.splice(0, buckets.length, ...Array(12).fill(0));
        const max = Math.max(...buckets, 100);
        const points = buckets.map((value, index) => {
          const x = index * (700 / 11);
          const y = 220 - Math.max(18, (value / max) * 190);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        });
        line.setAttribute('points', points.join(' '));
        area.setAttribute('points', `0,220 ${points.join(' ')} 700,220`);
      }

      // Top products
      const topContainer = document.getElementById('dashboard-top-products');
      const typeCounts = new Map();
      orders.forEach(order => {
        const name = String(order.type || 'Producto personalizado').trim() || 'Producto personalizado';
        typeCounts.set(name, (typeCounts.get(name) || 0) + 1);
      });
      const topTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
      if (topContainer) {
        topContainer.innerHTML = topTypes.length ? topTypes.map(([name, count]) => {
          const width = Math.max(18, Math.round((count / topTypes[0][1]) * 100));
          return `<div class="reference-rank"><div class="reference-rank-main"><span class="reference-product-icon"><i class="fa-solid fa-shirt"></i></span><div><span>${escapeHtml(name)}</span><div class="reference-progress"><i style="width:${width}%"></i></div></div></div><strong>${count * 60}</strong></div>`;
        }).join('') : `<p class="reference-empty">Sin productos vendidos registrados</p>`;
      }

      // Latest sales
      const container = document.getElementById('dashboard-orders-list');
      const recent = [...orders].reverse().slice(0, 4);

      if (container) {
        container.innerHTML = recent.length ? recent.map(o => {
          const date = o.date ? String(o.date).replace(' ', ' · ').slice(0, 16) : 'Sin fecha';
          const amount = Number(o.totalAmount) || 0;
          const statusClass = o.status === 'Completado' ? 'reference-status-completed' : o.status === 'En Proceso' ? 'reference-status-process' : 'reference-status-pending';
          return `<tr><td>${escapeHtml(date)}</td><td>${escapeHtml(o.clientName || 'Cliente')}</td><td>${escapeHtml(o.type || 'Personalizado')}</td><td>$ ${amount.toLocaleString('es-AR')}</td><td><span class="${statusClass}">${escapeHtml(o.status || 'Pendiente')}</span></td></tr>`;
        }).join('') : `<tr><td colspan="5" class="reference-empty">No hay ventas registradas.</td></tr>`;
      }

      // Low stock
      const stockContainer = document.getElementById('dashboard-low-stock');
      if (stockContainer) {
        const lowStock = inventory.filter(item => Number(item.stock) <= Number(item.minStock)).slice(0, 4);
        stockContainer.innerHTML = lowStock.length ? lowStock.map(item => `
          <div class="reference-stock-row">
            <span class="reference-stock-icon"><i class="fa-solid fa-box-open"></i></span>
            <span>${escapeHtml(item.name)}</span>
            <strong class="${Number(item.stock) <= 5 ? 'stock-critical' : 'stock-warning'}">Stock: ${Number(item.stock)}</strong>
          </div>
        `).join('') : `<p class="reference-empty">No hay productos con stock bajo</p>`;
      }
    }
