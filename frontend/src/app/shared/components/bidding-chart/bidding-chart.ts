import { Component, Input, OnChanges, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { Bid } from '../../../core/models/investor.model';

Chart.register(...registerables);

@Component({
  selector: 'app-bidding-chart',
  standalone: true,
  imports: [],
  templateUrl: './bidding-chart.html',
  styleUrl: './bidding-chart.css',
})
export class BiddingChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() bids: Bid[] = [];
  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;

  ngAfterViewInit(): void { this.createChart(); }
  ngOnChanges(): void { if (this.chart) this.updateChart(); }
  ngOnDestroy(): void { this.chart?.destroy(); }

  private createChart(): void {
    const ctx = this.chartCanvas?.nativeElement.getContext('2d');
    if (!ctx) return;

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: [],
        datasets: [{
          label: 'Bid Amount (₹ Lakhs)',
          data: [],
          backgroundColor: 'rgba(230, 163, 48, 0.82)',
          hoverBackgroundColor: 'rgba(247, 185, 65, 0.98)',
          borderColor: '#e6a330',
          borderWidth: 1,
          borderRadius: 5,
          maxBarThickness: 58
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 450 },
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: true, position: 'top', labels: { color: '#e9dfd1', usePointStyle: false, boxWidth: 28, padding: 22, font: { family: 'DM Sans', size: 11 } } },
          tooltip: {
            backgroundColor: '#211d18',
            titleColor: '#f4eee4',
            bodyColor: '#e6a330',
            borderColor: 'rgba(230,163,48,.5)',
            borderWidth: 1,
            padding: 12,
            callbacks: { label: context => ` ₹${Number(context.parsed.y).toLocaleString('en-IN')} Lakhs` }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 1,
            ticks: { color: '#d5c9ba', stepSize: 0.1, padding: 8, font: { family: 'DM Sans', size: 10 } },
            grid: { color: 'rgba(244,238,228,.10)'}
          },
          x: {
            ticks: { color: '#e2d8ca', maxRotation: 0, minRotation: 0, autoSkip: true, font: { family: 'DM Sans', size: 10 } },
            grid: { display: false }
          }
        }
      }
    };
    this.chart = new Chart(ctx, config);
    this.updateChart();
  }

  private updateChart(): void {
    if (!this.chart) return;
    this.chart.data.labels = this.bids.map(bid => bid.investor_name || 'Investor');
    this.chart.data.datasets[0].data = this.bids.map(bid => Number(bid.new_amount || 0));
    const yScale = this.chart.options.scales?.['y'];
    if (yScale) yScale.suggestedMax = this.bids.length ? undefined : 1;
    const yTicks = yScale?.ticks;
    if (yTicks) (yTicks as any).stepSize = this.bids.length ? undefined : 0.1;
    this.chart.update();
  }
}
