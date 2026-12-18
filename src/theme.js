import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#742d36', contrastText: '#fff8e8' },
    secondary: { main: '#89601e', contrastText: '#fff8e8' },
    background: { default: '#eee3ca', paper: '#fbf2df' },
    text: { primary: '#30251e', secondary: '#695744' },
    divider: '#d4bf96',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Source Sans 3", system-ui, sans-serif',
    h1: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 700 },
    h2: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 700 },
    h4: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 700 },
    h5: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 700 },
    h6: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 700 },
    overline: { fontFamily: '"Cinzel", Georgia, serif', fontWeight: 700, letterSpacing: '.1em' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 5 } } },
  },
});
