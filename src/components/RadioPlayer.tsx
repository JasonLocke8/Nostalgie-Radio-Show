import React, { useEffect, useState } from 'react';
import './RadioPlayer.css';
import { audioPlayer } from '../plugins/mediaPlayer';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import LanguageIcon from '@mui/icons-material/Language';
import TagIcon from '@mui/icons-material/Tag';

declare global {
  interface Window {
    // Expuesto por https://opportunity.shoutca.st/system/streaminfo.js
    centovacast?: any;
  }
}

const STATION_NAME = 'Nostalgie Radio Show';

const RadioPlayer: React.FC = () => {
  const [poweredOn, setPoweredOn] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [trackTitle, setTrackTitle] = useState<string>('');
  const [trackArtist, setTrackArtist] = useState<string>('');

  const titleToShow = trackTitle || '---';
  const artistToShow = trackArtist || '---';

  // Escuchar cambios de estado desde la notificación
  useEffect(() => {
    audioPlayer.onStateChange((isPlaying) => {
      console.log('State changed from native:', isPlaying);
      setPoweredOn(isPlaying);
    });
  }, []);

  // Asegura que el script de Shoutcast se re-ejecute después de que React monte los spans
  useEffect(() => {
    const tryInit = () => {
      const cc = window.centovacast;
      if (!cc) return false;

      cc.options = cc.options || {};
      cc.options.streaminfo = {
        ...(cc.options.streaminfo || {}),
        // Más frecuente y sin límite de polls
        poll_frequency: 3000,
        poll_limit: 0,
        manual: false,
      };

      if (cc.streaminfo?.run) {
        cc.streaminfo.run();
        return true;
      }

      return false;
    };

    // Intentar inmediatamente y luego reintentar unas veces mientras carga el script
    if (tryInit()) return;

    const interval = setInterval(() => {
      if (tryInit()) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: trackTitle || STATION_NAME,
        artist: trackArtist || 'En vivo',
      });
      navigator.mediaSession.setActionHandler('play', () => powerOn());
      navigator.mediaSession.setActionHandler('pause', () => powerOff());
      navigator.mediaSession.setActionHandler('stop', () => powerOff());
      navigator.mediaSession.playbackState = poweredOn ? 'playing' : 'none';
    }
  }, [poweredOn, trackTitle, trackArtist]);

  // Actualizar información de la canción desde el DOM del script Shoutcast
  useEffect(() => {
    const updateStreamInfo = () => {
      // Obtener los elementos que el script de Shoutcast llena - SIN data-username
      const artistElement = document.querySelector('.cc_streaminfo[data-username="nostalgie"][data-type="trackartist"]');
      const titleElement = document.querySelector('.cc_streaminfo[data-username="nostalgie"][data-type="tracktitle"]');
      const songElement = document.querySelector('.cc_streaminfo[data-username="nostalgie"][data-type="song"]');

      // Obtener y limpiar los textos
      const artistText = artistElement?.textContent?.trim() || '';
      const titleText = titleElement?.textContent?.trim() || '';
      const songText = songElement?.textContent?.trim() || '';

      console.log('Shoutcast Data - Artist:', artistText, 'Title:', titleText, 'Song:', songText);
      console.log('Elements:', { artistElement: !!artistElement, titleElement: !!titleElement, songElement: !!songElement });

      // Actualizar artista si es válido
      if (artistText && artistText !== '' && artistText !== 'Extended') {
        setTrackArtist(artistText);
      }
      
      // Actualizar título si es válido
      if (titleText && titleText !== '' && titleText !== 'Extended') {
        setTrackTitle(titleText);
      }
      
      // Si no tenemos datos separados, intentar parsear del elemento "song"
      if ((!titleText || !artistText) && songText && songText !== 'Cargando ...' && songText !== '') {
        // Intentar separar artista - título si viene en formato "Artista - Título"
        const parts = songText.split(' - ');
        if (parts.length >= 2) {
          const artist = parts[0].trim();
          const title = parts.slice(1).join(' - ').trim();
          if (!artistText && artist !== 'Extended') {
            setTrackArtist(artist);
          }
          if (!titleText && title !== 'Extended') {
            setTrackTitle(title);
          }
        } else if (!titleText && songText !== 'Extended') {
          setTrackTitle(songText);
        }
      }
    };

    // Ejecutar inmediatamente
    updateStreamInfo();

    // Actualizar cada 3 segundos
    const interval = setInterval(updateStreamInfo, 3000);

    return () => clearInterval(interval);
  }, []);

  const powerOn = () => {
    audioPlayer.play();
    setPoweredOn(true);
  };

  const powerOff = () => {
    audioPlayer.pause();
    setPoweredOn(false);
  };

  const togglePower = () => {
    if (poweredOn) {
      powerOff();
    } else {
      powerOn();
    }
  };



  return (
    <div className="nrs-player-wrap">
      {/* Header - Fuera del overlay */}
      <img src="/assets/header.png" alt="Nostalgie Radio Show" style={{ position: 'relative', zIndex: 10 }} />
      
      {/* Elementos ocultos para que el script de Shoutcast los actualice */}
      <div style={{ display: 'none' }}>
        <span className="cc_streaminfo" data-type="song" data-username="nostalgie"></span>
        <span className="cc_streaminfo" data-type="trackartist" data-username="nostalgie"></span>
        <span className="cc_streaminfo" data-type="tracktitle" data-username="nostalgie"></span>
        <span className="cc_streaminfo" data-type="source" data-username="nostalgie"></span>
      </div>

      <Box className="nrs-glass-card">
        <Stack direction="column" alignItems="center" spacing={3}>
          {/* Track Info */}
          <Stack alignItems="center" spacing={0.5} sx={{ minHeight: '60px', justifyContent: 'center' }}>
            <Typography 
              variant="h6" 
              sx={{ 
                fontWeight: 700, 
                color: 'rgba(255,255,255,0.95)',
                textAlign: 'center',
                textShadow: '0 2px 8px rgba(0,0,0,0.5)'
              }}
            >
              {titleToShow}
            </Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                color: 'rgba(255,255,255,0.7)',
                textAlign: 'center',
                textShadow: '0 1px 4px rgba(0,0,0,0.5)'
              }}
            >
              {artistToShow}
            </Typography>
          </Stack>

          {/* Power Button */}
          <Tooltip title={poweredOn ? 'Apagar' : 'Encender'} arrow>
            <IconButton
              onClick={togglePower}
              className={poweredOn ? 'nrs-power-btn active' : 'nrs-power-btn'}
              sx={{
                width: { xs: 80, sm: 90 },
                height: { xs: 80, sm: 90 },
                borderRadius: '50%',
                background: poweredOn 
                  ? 'linear-gradient(135deg, #ff0844 0%, #ffb199 100%)'
                  : 'rgba(255,255,255,0.08)',
                backdropFilter: 'blur(10px)',
                border: poweredOn 
                  ? '2px solid rgba(255,255,255,0.3)'
                  : '2px solid rgba(255,255,255,0.15)',
                color: poweredOn ? '#fff' : 'rgba(255,255,255,0.6)',
                boxShadow: poweredOn
                  ? '0 10px 40px rgba(255, 8, 68, 0.5), inset 0 1px 0 rgba(255,255,255,0.3)'
                  : '0 8px 25px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: poweredOn
                    ? '0 15px 50px rgba(255, 8, 68, 0.6), inset 0 1px 0 rgba(255,255,255,0.3)'
                    : '0 12px 35px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.15)'
                },
                '&:active': {
                  transform: 'translateY(0) scale(0.96)'
                }
              }}
            >
              {poweredOn ? (
                <StopIcon sx={{ fontSize: { xs: '2.5rem', sm: '3rem' } }} />
              ) : (
                <PlayArrowIcon sx={{ fontSize: { xs: '2.5rem', sm: '3rem' } }} />
              )}
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* Social Links Footer */}
      <Box sx={{ mt: 3 }}>
        <Stack direction="row" spacing={1.5} justifyContent="center" alignItems="center">
            <Tooltip title="Facebook" arrow>
              <IconButton 
                component="a" 
                href="https://www.facebook.com/share/1KCtqN71Ru/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="nrs-social-btn"
                sx={{
                  background: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.9)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    background: 'rgba(255,255,255,0.15)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)'
                  }
                }}
              >
                <FacebookIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Threads" arrow>
              <IconButton 
                component="a" 
                href="https://www.threads.com/@nostalgie_radio_show" 
                target="_blank" 
                rel="noopener noreferrer"
                className="nrs-social-btn"
                sx={{
                  background: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.9)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    background: 'rgba(255,255,255,0.15)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)'
                  }
                }}
              >
                <TagIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Instagram" arrow>
              <IconButton 
                component="a" 
                href="https://www.instagram.com/nostalgie_radio_show" 
                target="_blank" 
                rel="noopener noreferrer"
                className="nrs-social-btn"
                sx={{
                  background: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.9)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    background: 'rgba(255,255,255,0.15)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)'
                  }
                }}
              >
                <InstagramIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Sitio web" arrow>
              <IconButton 
                component="a" 
                href="https://www.nostalgieradioshow.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="nrs-social-btn"
                sx={{
                  background: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.9)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    background: 'rgba(255,255,255,0.15)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)'
                  }
                }}
              >
                <LanguageIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Información" arrow>
              <IconButton 
                onClick={() => setInfoOpen(true)}
                className="nrs-social-btn"
                sx={{
                  background: 'rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.9)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    background: 'rgba(255,255,255,0.15)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)'
                  }
                }}
              >
                <InfoOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Stack>
      </Box>

      {/* Info Dialog */}
      <Dialog
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        PaperProps={{
          sx: {
            background: 'rgba(20,20,20,0.85)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: 'rgba(255,255,255,0.9)'
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: 'rgba(255,255,255,0.95)' }}>
          Acerca de Nostalgie Radio Show
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.25} sx={{ mt: 0.5 }}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>
              Versión de la app 2.0
            </Typography>
            <Typography variant="subtitle2" sx={{ mt: 1, fontWeight: 700, color: 'rgba(255,255,255,0.95)' }}>
              Equipo
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>
              Alejandro Benestucci — Programador musical
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>
              Anita Rey — Locución
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>
              César González — Webmaster / Redes sociales
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)' }}>
              © Nostalgie Radio Show
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5, color: 'rgba(255,255,255,0.85)' }}>
              App creada por Nicolás González
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInfoOpen(false)} sx={{ color: '#fff' }}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default RadioPlayer;
