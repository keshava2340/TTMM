import {
  Component,
  Input,
  OnChanges,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import {
  Chart,
  ChartConfiguration,
  registerables
} from 'chart.js';

import { Bid } from '../../../core/models/investor.model';

Chart.register(...registerables);

const bidValueLabels = {
  id: 'bidValueLabels',
  afterDatasetsDraw(chart: Chart) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    ctx.save();
    ctx.fillStyle = '#f4eee4';
    ctx.font = '600 13px \"DM Sans\", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    meta.data.forEach((bar: any, index: number) => {
      const value = Number((chart.data.datasets[0].data as number[])[index] || 0);
      ctx.fillText(`₹${value}L`, bar.x, bar.y - 6);
    });
    ctx.restore();
  }
};

@Component({
  selector: 'app-bidding-chart',
  standalone: true,
  imports: [],
  templateUrl: './bidding-chart.html',
  styleUrl: './bidding-chart.css',
})
export class BiddingChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() bids: Bid[] = [];

  @ViewChild('chartCanvas')
  chartCanvas!: ElementRef<HTMLCanvasElement>;

  private chart?: Chart;

  ngAfterViewInit(): void {
    this.createChart();
  }

  ngOnChanges(): void {
    if (this.chart) {
      this.updateChart();
    }
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  // Keep investor labels readable by wrapping longer names into at most two lines.
  private formatInvestorName(name: string): string[] {
    const words = (name || 'Investor').trim().split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;

      if (candidate.length > 14 && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = candidate;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    if (lines.length > 2) {
      lines[1] = lines.slice(1).join(' ');
      lines.length = 2;
    }

    return lines;
  }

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
          backgroundColor: 'rgba(217, 164, 65, 0.82)',
          hoverBackgroundColor: 'rgba(217, 164, 65, 0.98)',
          borderColor: '#d9a441',
          borderWidth: 1,
          borderRadius: 5,
          maxBarThickness: 65
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 450 },
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              color: '#e9dfd1',
              usePointStyle: false,
              boxWidth: 32,
              padding: 25,
              font: {
                family: 'DM Sans',
                size: 15,
                weight: 600
              }
            }
          },
          tooltip: {
            backgroundColor: '#211d18',
            titleColor: '#f4eee4',
            bodyColor: '#d9a441',
            borderColor: 'rgba(230,163,48,.5)',
            borderWidth: 1,
            padding: 15,
            titleFont: {
              family: 'DM Sans',
              size: 15,
              weight: 600
            },
            bodyFont: {
              family: 'DM Sans',
              size: 14,
              weight: 500
            },
            callbacks: {
              label: context =>
                ` ₹${Number(context.parsed.y).toLocaleString('en-IN')}L`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 1,
            ticks: {
              color: '#d5c9ba',
              padding: 10,
              font: {
                family: 'DM Sans',
                size: 13,
                weight: 500
              }
            },
            grid: {
              color: 'rgba(244,238,228,.10)'
            }
          },
          x: {
            ticks: {
              color: '#e2d8ca',
              maxRotation: 0,
              minRotation: 0,
              autoSkip: false,
              padding: 10,
              font: {
                family: 'DM Sans',
                size: 14,
                weight: 600
              }
            },
            grid: {
              display: false
            }
          }
        }
      }
    };

    this.chart = new Chart(ctx, { ...config, plugins: [bidValueLabels] });
    this.updateChart();
  }

  private updateChart(): void {
    if (!this.chart) return;

    this.chart.data.labels = this.bids.map(bid =>
      this.formatInvestorName(bid.investor_name || 'Investor')
    );

    this.chart.data.datasets[0].data = this.bids.map(bid =>
      Number(bid.new_amount || 0)
    );

    const yScale = this.chart.options.scales?.['y'];
    if (yScale) {
      const maxBid = Math.max(0, ...this.bids.map(b => Number(b.new_amount || 0)));
      yScale.suggestedMax = maxBid > 0 ? Math.ceil(maxBid * 1.18) : 1;
    }

    const yTicks = yScale?.ticks;
    if (yTicks) {
      (yTicks as any).stepSize = undefined;
    }

    this.chart.update();
  }
}
