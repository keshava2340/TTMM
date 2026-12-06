import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BiddingChart } from './bidding-chart';

describe('BiddingChart', () => {
  let component: BiddingChart;
  let fixture: ComponentFixture<BiddingChart>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BiddingChart]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BiddingChart);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
