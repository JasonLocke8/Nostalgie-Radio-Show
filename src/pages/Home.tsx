import { IonContent, IonPage } from '@ionic/react';
import RadioPlayer from '../components/RadioPlayer';
import './Home.css';

const Home: React.FC = () => {
  return (
    <IonPage>
      <IonContent fullscreen>
        <RadioPlayer />
      </IonContent>
    </IonPage>
  );
};

export default Home;
