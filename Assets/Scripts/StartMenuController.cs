using System.Collections;
using UnityEngine;
using UnityEngine.SceneManagement;

public class StartMenuController : MonoBehaviour
{
    [SerializeField] private AudioSource startAudioSource;
    [SerializeField] private AudioSource quitAudioSource;
    [SerializeField] private float buttonSoundDelay = 0.15f;

    public void OnStartClick()
    {
        StartCoroutine(LoadLabRoutine());
    }

    public void OnQuitClick()
    {
        StartCoroutine(QuitRoutine());
    }

    private IEnumerator LoadLabRoutine()
    {
        startAudioSource.Play();

        yield return new WaitForSeconds(buttonSoundDelay);

        SceneManager.LoadScene("Lab");
    }

    private IEnumerator QuitRoutine()
    {
        quitAudioSource.Play();

        yield return new WaitForSeconds(buttonSoundDelay);

#if UNITY_EDITOR
        UnityEditor.EditorApplication.isPlaying = false;
#else
        Application.Quit();
#endif
    }
}