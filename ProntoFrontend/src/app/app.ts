import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterLinkWithHref, RouterLink } from '@angular/router';
import { filter, from, interval, map, Observable, of, take } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink,
    RouterLinkWithHref],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('Pratice');

  open() {
    console.log('open it')
  }
  constructor() {
    const numbers = new Observable<number>(ob => {
      ob.next(10);
      ob.next(20);
      ob.next(30);
    })
    numbers.pipe(map(res => res === 20)).subscribe(dsts => {
      console.log(dsts);
    })
    const fro$=of({id:1,name:'sitha'},{id:2,name:'ramudu',j:'had'})
   const a= fro$.pipe(map(v=>v.name.includes('si'))).subscribe(res=>{
    console.log(res)
   });
    console.log(a)
    // fro$.pipe(map(v=>v.name.toUpperCase()),filter(user=>user=='RAMUDU')).subscribe({
    //   next:val=>{
    //     console.log(val);
    //   }
    //   ,complete:()=>{
    //     console.log('completed the thing !!!');
    //   }
    // })
    const obj$ = of('Angulaar', 'hellow', 'harsha', 'vardhan');
    obj$.pipe(map(user=>user.toUpperCase())).subscribe({
      next: varl => console.log(varl),
      complete: () => console.log("completed")
    })
    //   interval(5000).subscribe(value => {
    //     console.log(value);
    //   })
    //   setTimeout(()=>{
    //    console.log("hellow")
    //   },3000)
    //   setInterval(()=>{
    //     console.log("hi")
    //   },5000)
    //   interval(5000).pipe(take(5)).subscribe(()=>{
    //     console.log("intervel take 5 only")})
  }
  takedata(event: Event) {
    const data = (event.target as HTMLSelectElement).value;
    console.log(data)
  }
  typing(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    console.log(val);
  }
}
